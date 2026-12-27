import { DurableObject } from 'cloudflare:workers'
import { randomSeed } from '../src/game/rng'
import { CLOSE, parseClientMessage, type ClientMessage, type RoomError, type ServerMessage } from '../src/online/protocol'
import { createRoom, join, nextTick, reduceRoom, roomView, type RoomAction, type RoomContext, type RoomState } from '../src/online/room'
import { placeData } from './places'

/** A room nobody has joined is deleted after this long. */
const UNUSED_ROOM_MS = 30 * 60_000
/** Longer messages are dropped unread; real ones are a few hundred bytes. */
const MAX_MESSAGE_LENGTH = 4096

/** What each connection remembers across hibernation: who it belongs to once joined. */
interface Attachment {
  memberId: string | null
}

const send = (ws: WebSocket, msg: ServerMessage) => {
  try {
    ws.send(JSON.stringify(msg))
  } catch {
    // The connection is already closing; its close event cleans up.
  }
}
const attachment = (ws: WebSocket) => (ws.deserializeAttachment() as Attachment | null) ?? { memberId: null }
/** Tells the device why it can't be in the room and closes the connection for good. */
const refuse = (ws: WebSocket, error: RoomError) => {
  send(ws, { type: 'error', error })
  ws.close(CLOSE.refused, error)
}

function toAction(msg: Exclude<ClientMessage, { type: 'join' }>, memberId: string, now: number): RoomAction {
  switch (msg.type) {
    case 'setColor':
      return { type: 'setColor', memberId, color: msg.color }
    case 'updateSettings':
      return { type: 'updateSettings', memberId, settings: msg.settings }
    case 'toggleCategory':
      return { type: 'toggleCategory', memberId, category: msg.category }
    case 'draft':
      return { type: 'draft', memberId, circle: msg.circle }
    case 'submit':
      return { type: 'submit', memberId, circle: msg.circle, now }
    case 'toLobby':
      return { type: 'toLobby', memberId }
    case 'start':
    case 'ready':
    case 'playAgain':
    case 'leave':
      return { type: msg.type, memberId, now }
  }
}

/**
 * One online room (one Durable Object per room code). It holds the room's state, applies the
 * rules in src/online/room.ts to every message and to the clock (alarms), stores the result and
 * sends every connected member their own view. Uses hibernatable WebSockets, so an idle room
 * costs nothing.
 */
export class Room extends DurableObject<Env> {
  private state: RoomState | null = null
  /** The alarm as last set by this instance; `undefined` until then (e.g. after hibernation). */
  private alarmAt: number | null | undefined

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    void ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get<RoomState>('room')) ?? null
    })
  }

  private get rules(): RoomContext {
    const { pool, geometry } = placeData()
    return { pool, geometry, seed: randomSeed }
  }

  /** Sets up the room under `code`; `false` if it exists already (the code is taken). */
  async create(code: string): Promise<boolean> {
    if (this.state) return false
    this.state = createRoom(code)
    await this.ctx.storage.put('room', this.state)
    this.alarmAt = Date.now() + UNUSED_ROOM_MS
    await this.ctx.storage.setAlarm(this.alarmAt)
    return true
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 })
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ memberId: null } satisfies Attachment)
    if (!this.state) refuse(server, 'notFound')
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > MAX_MESSAGE_LENGTH) return
    const msg = parseClientMessage(data)
    if (!msg) return
    if (!this.state) return refuse(ws, 'notFound')
    const { memberId } = attachment(ws)
    const now = Date.now()
    if (msg.type === 'join') {
      if (memberId) return
      const joined = join(this.state, { ...msg, now })
      if ('error' in joined) return refuse(ws, joined.error)
      // One connection per member: a reload or second tab takes over.
      for (const other of this.ctx.getWebSockets()) {
        if (other !== ws && attachment(other).memberId === joined.memberId) {
          other.serializeAttachment({ memberId: null } satisfies Attachment)
          other.close(CLOSE.replaced, 'replaced')
        }
      }
      ws.serializeAttachment({ memberId: joined.memberId } satisfies Attachment)
      await this.commit(joined.state)
      return
    }
    if (!memberId) return
    // A draft changes only the drafter's own view: only they hear back.
    await this.commit(reduceRoom(this.state, toAction(msg, memberId, now), this.rules), msg.type === 'draft' ? memberId : undefined)
  }

  async webSocketClose(ws: WebSocket) {
    await this.gone(ws)
  }

  async webSocketError(ws: WebSocket) {
    await this.gone(ws)
  }

  /** A connection closed: its member is offline unless they have another one. */
  private async gone(ws: WebSocket) {
    const { memberId } = attachment(ws)
    ws.serializeAttachment({ memberId: null } satisfies Attachment)
    if (!memberId || !this.state) return
    const stillThere = this.ctx.getWebSockets().some((o) => o !== ws && attachment(o).memberId === memberId)
    if (!stillThere) await this.commit(reduceRoom(this.state, { type: 'disconnect', memberId, now: Date.now() }, this.rules))
  }

  async alarm() {
    if (!this.state) return
    if (this.state.members.length === 0) return this.delete()
    this.alarmAt = null // it has fired
    const prev = this.state
    await this.commit(reduceRoom(prev, { type: 'tick', now: Date.now() }, this.rules))
    // Nothing changed (commit did nothing): still keep the clock running, without firing in a loop.
    const tick = this.state === prev ? nextTick(prev) : null
    if (tick !== null) {
      this.alarmAt = Math.max(tick, Date.now() + 1000)
      await this.ctx.storage.setAlarm(this.alarmAt)
    }
  }

  /**
   * Stores the new state, schedules the next tick, tells removed members and sends everyone (or
   * only `onlyTo`) their view. Nothing happens if the rules left the state unchanged.
   */
  private async commit(next: RoomState, onlyTo?: string) {
    const prev = this.state
    if (next === prev) return
    if (next.members.length === 0 && prev && prev.members.length > 0) {
      for (const ws of this.ctx.getWebSockets()) if (attachment(ws).memberId) this.closeRemoved(ws)
      return this.delete()
    }

    this.state = next
    await this.ctx.storage.put('room', next)
    const tick = nextTick(next)
    // An empty room keeps the alarm that deletes it when nobody joins.
    if (tick !== this.alarmAt && (tick !== null || next.members.length > 0)) {
      this.alarmAt = tick
      if (tick !== null) await this.ctx.storage.setAlarm(tick)
      else await this.ctx.storage.deleteAlarm()
    }

    const now = Date.now()
    const members = new Set(next.members.map((m) => m.id))
    for (const ws of this.ctx.getWebSockets()) {
      const { memberId } = attachment(ws)
      if (!memberId) continue
      if (!members.has(memberId)) this.closeRemoved(ws)
      else if (!onlyTo || memberId === onlyTo) send(ws, { type: 'state', view: roomView(next, memberId), now })
    }
  }

  /** Tells a removed member's connection and closes it for good. */
  private closeRemoved(ws: WebSocket) {
    ws.serializeAttachment({ memberId: null } satisfies Attachment)
    send(ws, { type: 'removed' })
    ws.close(CLOSE.removed, 'removed')
  }

  /** The room is empty: it is gone for good, and its code free again. */
  private async delete() {
    this.state = null
    this.alarmAt = null
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }
}
