import { useCallback, useEffect, useRef, useState } from 'react'
import { CLOSE, isFinalClose, roomSocketPath, type ClientMessage, type RoomError, type ServerMessage } from './protocol'
import { REMOVE_AFTER_MS, type RoomView } from './room'
import { deviceToken, type Profile } from './session'

/** Waits before reconnecting: quickly at first, then every few seconds. */
const RETRY_MS = [500, 1000, 2000, 4000]

/** Why this device is out of the room for good. */
export type RoomEnd = RoomError | 'removed' | 'replaced'

export interface RoomConnection {
  /** The room as this device sees it; `null` until the first state arrives. */
  view: RoomView | null
  /** Whether the connection is up (otherwise it is being (re)established). */
  connected: boolean
  /** Set once the device is out of the room for good; the connection stays closed. */
  ended: RoomEnd | null
  /** Server clock minus this device's clock, in ms: turns the server's deadlines into local time. */
  clockOffset: number
  /** Sends to the room; `false` if the connection is down and the message was dropped. */
  send: (msg: ClientMessage) => boolean
  /**
   * Leaves the room. With the connection down, the leave is sent in the background once the room
   * can be reached again, so the others don't wait for this device.
   */
  leave: () => void
}

const socketUrl = (code: string) => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${roomSocketPath(code)}`

/** Leaves still on their way, by room code: each entry stops its attempts. */
const pendingLeaves = new Map<string, () => void>()

/**
 * Tells room `code` that this device left, over a connection of its own that rejoins and leaves
 * at once. Retries until the room confirms; gives up once the room would have removed the
 * offline device anyway.
 */
function leaveInBackground(code: string, profile: Profile) {
  pendingLeaves.get(code)?.()
  const giveUpAt = Date.now() + REMOVE_AFTER_MS
  let attempt = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let socket: WebSocket | null = null
  let stopped = false
  const stop = () => {
    stopped = true
    clearTimeout(retry)
    socket?.close(1000)
    if (pendingLeaves.get(code) === stop) pendingLeaves.delete(code)
  }
  const connect = () => {
    if (Date.now() > giveUpAt) return stop()
    const ws = (socket = new WebSocket(socketUrl(code)))
    ws.onopen = () => {
      const { name, color } = profile
      ws.send(JSON.stringify({ type: 'join', token: deviceToken(), name, color } satisfies ClientMessage))
      ws.send(JSON.stringify({ type: 'leave' } satisfies ClientMessage))
    }
    ws.onclose = (e) => {
      if (stopped) return
      socket = null
      // Removed (the leave arrived), refused or replaced (the device is back in the room): done.
      if (isFinalClose(e.code)) return stop()
      retry = setTimeout(connect, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)])
    }
  }
  pendingLeaves.set(code, stop)
  connect()
}

/**
 * Keeps this device in the room `code`: connects, joins (or rejoins: the device token keeps its
 * seat), follows the room's state and reconnects after a drop.
 */
export function useRoom(code: string, profile: Profile): RoomConnection {
  const [view, setView] = useState<RoomView | null>(null)
  const [connected, setConnected] = useState(false)
  const [ended, setEnded] = useState<RoomEnd | null>(null)
  const [clockOffset, setClockOffset] = useState(0)
  const socketRef = useRef<WebSocket | null>(null)
  // Joining needs the profile only once per connection; it doesn't restart the connection.
  const profileRef = useRef(profile)
  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  useEffect(() => {
    let stopped = false
    let attempt = 0
    let retry: ReturnType<typeof setTimeout> | undefined

    // Back in the room: a leave still on its way would throw this device out again.
    pendingLeaves.get(code)?.()

    const connect = () => {
      const ws = new WebSocket(socketUrl(code))
      socketRef.current = ws
      // Every message took a while, so each sample underestimates the offset: the largest is closest.
      let offset = -Infinity
      ws.onopen = () => {
        attempt = 0
        const { name, color } = profileRef.current
        ws.send(JSON.stringify({ type: 'join', token: deviceToken(), name, color } satisfies ClientMessage))
      }
      ws.onmessage = (e: MessageEvent<string>) => {
        const msg = JSON.parse(e.data) as ServerMessage
        if (msg.type === 'state') {
          setView(msg.view)
          offset = Math.max(offset, msg.now - Date.now())
          setClockOffset(offset)
          setConnected(true)
        } else {
          stopped = true
          setEnded(msg.type === 'error' ? msg.error : 'removed')
        }
      }
      ws.onclose = (e) => {
        if (socketRef.current === ws) socketRef.current = null
        setConnected(false)
        if (e.code === CLOSE.replaced) setEnded('replaced')
        if (stopped || isFinalClose(e.code)) return
        retry = setTimeout(connect, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)])
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      socketRef.current?.close(1000)
      socketRef.current = null
    }
  }, [code])

  const send = useCallback((msg: ClientMessage) => {
    const ws = socketRef.current
    if (ws?.readyState !== WebSocket.OPEN) return false
    ws.send(JSON.stringify(msg))
    return true
  }, [])

  const leave = useCallback(() => {
    if (!send({ type: 'leave' })) leaveInBackground(code, profileRef.current)
  }, [code, send])

  return { view, connected, ended, clockOffset, send, leave }
}
