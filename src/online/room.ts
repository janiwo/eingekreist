import type { MultiPolygon, Polygon } from 'geojson'
import { drawPlace, type Draw, type PlacePool } from '../game/draw'
import type { RngState } from '../game/rng'
import { gameWinner } from '../game/scoring'
import {
  defaultPlayerName,
  firstFreeColor,
  isPlayerColor,
  nextPlayerIds,
  scoreTurns,
  validCircle,
  withCategoryToggled,
  withSettings,
  type RoundResult,
  type Turn,
} from '../game/state'
import {
  DEFAULT_SETTINGS,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Category,
  type Circle,
  type Player,
  type Settings,
} from '../game/types'

/**
 * An online room (spec §1.1): players on their own devices play one game together. This module
 * is the room's whole rule book, pure and synchronous; the room server (worker/room.ts) feeds it
 * messages and the clock, stores the result and sends every member their view of it.
 */

/** A member offline this long is removed from the room for good. */
export const REMOVE_AFTER_MS = 60_000
/**
 * The room scores this long after the deadline: a device's timer ends a little after the room's
 * (the message with the room's clock took a while), and its last circle is still on its way.
 */
export const DEADLINE_GRACE_MS = 1000
/** A host offline this long hands the role to the next member. */
export const HOST_HANDOVER_MS = 30_000

export interface Member {
  /** Public ID, shown to everyone: `p1`, `p2` … in join order. */
  id: string
  /** Secret device token: whoever presents it is this member (e.g. after a reload). */
  token: string
  name: string
  color: string
  connected: boolean
  /** Since when the member has been offline (ms since the epoch); `null` while connected. */
  offlineSince: number | null
}

export interface OnlineRound {
  /** 1-based. */
  number: number
  placeId: string
  category: Category
  /** Who draws this round: every player, or in sudden death only those tied on top. */
  playerIds: string[]
  /** When time runs out (ms since the epoch); `null` without a time limit. */
  deadline: number | null
  /** The circle each player has placed so far. Secret: submitted automatically when time runs out. */
  drafts: Record<string, Circle>
  /** Submitted circles. Secret until the reveal: everyone only learns who has submitted. */
  submitted: Record<string, Circle>
  /** Set once the round is scored (the reveal). */
  result: OnlineResult | null
  /** Who has tapped „Ready“ after the reveal. */
  readyIds: string[]
}

export interface OnlineResult extends RoundResult {
  /** Every player's turn, in `playerIds` order. */
  turns: Turn[]
}

export interface OnlineGame {
  /** In join order. Players removed from the room leave the game too. */
  players: Player[]
  rng: RngState
  usedPlaceIds: string[]
  round: OnlineRound
}

export interface RoomState {
  code: string
  /** `null` only while the room is empty. */
  hostId: string | null
  /** In join order. */
  members: Member[]
  /** Number for the next member's ID; IDs are never reused within a room. */
  nextMemberNumber: number
  settings: Settings
  /** `lobby` until the host starts; `finished` shows the final standings of `game`. */
  phase: 'lobby' | 'playing' | 'finished'
  game: OnlineGame | null
}

/** What the rules need from outside: the place data and a source of seeds. */
export interface RoomContext {
  pool: PlacePool
  geometry: (placeId: string) => Polygon | MultiPolygon | undefined
  seed: () => RngState
}

export type JoinError = 'started' | 'full' | 'nameTaken'

export type RoomAction =
  | { type: 'join'; token: string; name: string; color: string; now: number }
  | { type: 'disconnect'; memberId: string; now: number }
  | { type: 'leave'; memberId: string; now: number }
  | { type: 'setColor'; memberId: string; color: string }
  | { type: 'updateSettings'; memberId: string; settings: Partial<Omit<Settings, 'categories'>> }
  | { type: 'toggleCategory'; memberId: string; category: Category }
  | { type: 'start'; memberId: string; now: number }
  | { type: 'draft'; memberId: string; circle: Circle }
  | { type: 'submit'; memberId: string; circle: Circle; now: number }
  | { type: 'ready'; memberId: string; now: number }
  | { type: 'playAgain'; memberId: string; now: number }
  | { type: 'toLobby'; memberId: string }
  /** The clock: time limits, offline members, host handover. */
  | { type: 'tick'; now: number }

export function createRoom(code: string): RoomState {
  return { code, hostId: null, members: [], nextMemberNumber: 1, settings: { ...DEFAULT_SETTINGS }, phase: 'lobby', game: null }
}

/** The name a member joins under: trimmed and shortened, or the first free „Player N“. */
function memberName(typed: string, members: readonly Member[]): string {
  const name = typed.trim().slice(0, MAX_NAME_LENGTH)
  if (name) return name
  const taken = new Set(members.map((m) => m.name.toLowerCase()))
  let n = 1
  while (taken.has(defaultPlayerName(n).toLowerCase())) n++
  return defaultPlayerName(n)
}

/**
 * Joins the room, or reconnects: a token that belongs to a member takes over that member (a
 * reload, a second tab). Strangers can only join in the lobby, up to the player limit, under a
 * name nobody has.
 */
export function join(state: RoomState, action: Extract<RoomAction, { type: 'join' }>): { state: RoomState; memberId: string } | { error: JoinError } {
  const known = state.members.find((m) => m.token === action.token)
  if (known) {
    const members = state.members.map((m) => (m === known ? { ...m, connected: true, offlineSince: null } : m))
    return { state: { ...state, members }, memberId: known.id }
  }
  if (state.phase !== 'lobby') return { error: 'started' }
  if (state.members.length >= MAX_PLAYERS) return { error: 'full' }
  const name = memberName(action.name, state.members)
  if (state.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) return { error: 'nameTaken' }
  const colorFree = isPlayerColor(action.color) && !state.members.some((m) => m.color === action.color)
  const member: Member = {
    id: `p${state.nextMemberNumber}`,
    token: action.token,
    name,
    color: colorFree ? action.color : firstFreeColor(state.members),
    connected: true,
    offlineSince: null,
  }
  return {
    state: { ...state, members: [...state.members, member], nextMemberNumber: state.nextMemberNumber + 1, hostId: state.hostId ?? member.id },
    memberId: member.id,
  }
}

function newRound(number: number, draw: Draw, playerIds: string[], settings: Settings, now: number): OnlineRound {
  return {
    number,
    placeId: draw.placeId,
    category: draw.category,
    playerIds,
    deadline: settings.turnSeconds === null ? null : now + settings.turnSeconds * 1000,
    drafts: {},
    submitted: {},
    result: null,
    readyIds: [],
  }
}

/** A new game with every member, or the room unchanged if no place can be drawn. */
function startGame(state: RoomState, ctx: RoomContext, now: number): RoomState {
  const draw = drawPlace(ctx.pool, state.settings.categories, [], ctx.seed())
  if (!draw) return state
  const players = state.members.map(({ id, name, color }) => ({ id, name, color, score: 0 }))
  return {
    ...state,
    phase: 'playing',
    game: { players, rng: draw.rng, usedPlaceIds: [draw.placeId], round: newRound(1, draw, players.map((p) => p.id), state.settings, now) },
  }
}

/**
 * Scores the round once everyone has submitted, or once time is up: then a placed circle counts
 * as submitted, like in the hotseat game. Unchanged otherwise.
 */
function scoreIfDone(state: RoomState, ctx: RoomContext, now: number): RoomState {
  const game = state.game
  if (state.phase !== 'playing' || !game || game.round.result) return state
  const { round } = game
  const timeUp = round.deadline !== null && now >= round.deadline + DEADLINE_GRACE_MS
  if (!timeUp && !round.playerIds.every((id) => round.submitted[id])) return state
  const geometry = ctx.geometry(round.placeId)
  if (!geometry) return state

  const turns = round.playerIds.map((playerId): Turn => {
    const circle = round.submitted[playerId] ?? round.drafts[playerId] ?? null
    return { playerId, outcome: circle ? 'submitted' : 'timedOut', circle }
  })
  const { hitIds, winnerIds } = scoreTurns(turns, geometry)
  const players = game.players.map((p) => (winnerIds.includes(p.id) ? { ...p, score: p.score + 1 } : p))
  const gameOver =
    gameWinner(players, state.settings.targetScore) !== null ||
    drawPlace(ctx.pool, state.settings.categories, game.usedPlaceIds, game.rng) === null
  const result: OnlineResult = { turns, hitIds, winnerIds, gameOver }
  return { ...state, game: { ...game, players, round: { ...round, result, readyIds: [] } } }
}

/**
 * Who has to tap „Ready“ before the game goes on: the connected players of the next round (or of
 * the end screen). Players out in sudden death just watch.
 */
export function readyRequired(state: RoomState): string[] {
  const game = state.game
  if (!game?.round.result) return []
  const ids = game.round.result.gameOver ? game.players.map((p) => p.id) : nextPlayerIds({ players: game.players, settings: state.settings })
  return ids.filter((id) => state.members.some((m) => m.id === id && m.connected))
}

/** Starts the next round (or ends the game) once everyone required is ready. */
function advanceIfReady(state: RoomState, ctx: RoomContext, now: number): RoomState {
  const game = state.game
  if (state.phase !== 'playing' || !game?.round.result) return state
  const required = readyRequired(state)
  if (required.length === 0 || !required.every((id) => game.round.readyIds.includes(id))) return state
  const draw = game.round.result.gameOver ? null : drawPlace(ctx.pool, state.settings.categories, game.usedPlaceIds, game.rng)
  if (!draw) return { ...state, phase: 'finished' }
  const playerIds = nextPlayerIds({ players: game.players, settings: state.settings })
  return {
    ...state,
    game: {
      ...game,
      rng: draw.rng,
      usedPlaceIds: [...game.usedPlaceIds, draw.placeId],
      round: newRound(game.round.number + 1, draw, playerIds, state.settings, now),
    },
  }
}

const omit = <T>(record: Record<string, T>, key: string): Record<string, T> => {
  const { [key]: _, ...rest } = record
  return rest
}

/** Removes a member for good. A game left with fewer than two players ends with the standings as they are. */
function removeMember(state: RoomState, memberId: string, ctx: RoomContext, now: number): RoomState {
  const members = state.members.filter((m) => m.id !== memberId)
  if (members.length === state.members.length) return state
  const hostId = state.hostId === memberId ? (members.find((m) => m.connected) ?? members[0])?.id ?? null : state.hostId
  let next: RoomState = { ...state, members, hostId }
  const game = state.game
  if (state.phase === 'playing' && game) {
    const { round } = game
    const players = game.players.filter((p) => p.id !== memberId)
    // Without the leaver, someone may now lead alone at the target: then the reveal ends the game.
    const result =
      round.result && !round.result.gameOver && gameWinner(players, state.settings.targetScore) !== null
        ? { ...round.result, gameOver: true }
        : round.result
    next = {
      ...next,
      game: {
        ...game,
        players,
        round: {
          ...round,
          playerIds: round.playerIds.filter((id) => id !== memberId),
          drafts: omit(round.drafts, memberId),
          submitted: omit(round.submitted, memberId),
          readyIds: round.readyIds.filter((id) => id !== memberId),
          result,
        },
      },
    }
    if (players.length < MIN_PLAYERS) return { ...next, phase: 'finished' }
    next = advanceIfReady(scoreIfDone(next, ctx, now), ctx, now)
  }
  return next
}

/** The member after `id` in join order (wrapping around) who is connected, if any. */
function nextConnectedAfter(members: readonly Member[], id: string): Member | undefined {
  const i = members.findIndex((m) => m.id === id)
  return [...members.slice(i + 1), ...members.slice(0, i)].find((m) => m.connected)
}

function tick(state: RoomState, ctx: RoomContext, now: number): RoomState {
  let next = state
  for (const m of state.members) {
    if (!m.connected && m.offlineSince !== null && now - m.offlineSince >= REMOVE_AFTER_MS) next = removeMember(next, m.id, ctx, now)
  }
  const host = next.members.find((m) => m.id === next.hostId)
  if (host && !host.connected && host.offlineSince !== null && now - host.offlineSince >= HOST_HANDOVER_MS) {
    const heir = nextConnectedAfter(next.members, host.id)
    if (heir) next = { ...next, hostId: heir.id }
  }
  return advanceIfReady(scoreIfDone(next, ctx, now), ctx, now)
}

/**
 * The room's state machine. Actions by members who aren't (or are no longer) in the room, or
 * that the rules don't allow right now, leave the state unchanged. `join` goes through `join`,
 * which can fail.
 */
export function reduceRoom(state: RoomState, action: RoomAction, ctx: RoomContext): RoomState {
  if (action.type === 'tick') return tick(state, ctx, action.now)
  if (action.type === 'join') {
    const joined = join(state, action)
    return 'error' in joined ? state : joined.state
  }
  const member = state.members.find((m) => m.id === action.memberId)
  if (!member) return state
  const isHost = member.id === state.hostId
  const game = state.game
  const round = game?.round
  /** Whether the member may still place a circle this round. */
  const drawing = state.phase === 'playing' && !!round && !round.result && round.playerIds.includes(member.id) && !round.submitted[member.id]

  switch (action.type) {
    case 'disconnect': {
      const members = state.members.map((m) => (m === member ? { ...m, connected: false, offlineSince: action.now } : m))
      // Someone the ready check waited for is gone: maybe everyone else is ready.
      return advanceIfReady({ ...state, members }, ctx, action.now)
    }

    case 'leave':
      return removeMember(state, member.id, ctx, action.now)

    case 'setColor': {
      if (state.phase !== 'lobby' || !isPlayerColor(action.color)) return state
      if (state.members.some((m) => m.color === action.color)) return state
      return { ...state, members: state.members.map((m) => (m === member ? { ...m, color: action.color } : m)) }
    }

    case 'updateSettings':
      if (!isHost || state.phase !== 'lobby') return state
      return { ...state, settings: withSettings(state.settings, action.settings) }

    case 'toggleCategory': {
      if (!isHost || state.phase !== 'lobby') return state
      const settings = withCategoryToggled(state.settings, action.category)
      return settings === state.settings ? state : { ...state, settings }
    }

    case 'start':
      if (!isHost || state.phase !== 'lobby' || state.members.length < MIN_PLAYERS) return state
      return startGame(state, ctx, action.now)

    case 'draft': {
      const circle = validCircle(action.circle)
      if (!drawing || !game || !round || !circle) return state
      return { ...state, game: { ...game, round: { ...round, drafts: { ...round.drafts, [member.id]: circle } } } }
    }

    case 'submit': {
      const circle = validCircle(action.circle)
      if (!drawing || !game || !round || !circle) return state
      const next = { ...state, game: { ...game, round: { ...round, submitted: { ...round.submitted, [member.id]: circle } } } }
      return scoreIfDone(next, ctx, action.now)
    }

    case 'ready': {
      if (state.phase !== 'playing' || !game || !round?.result || round.readyIds.includes(member.id)) return state
      if (!game.players.some((p) => p.id === member.id)) return state
      const next = { ...state, game: { ...game, round: { ...round, readyIds: [...round.readyIds, member.id] } } }
      return advanceIfReady(next, ctx, action.now)
    }

    case 'playAgain':
      if (!isHost || state.phase !== 'finished' || state.members.length < MIN_PLAYERS) return state
      return startGame(state, ctx, action.now)

    case 'toLobby':
      if (!isHost || state.phase !== 'finished') return state
      return { ...state, phase: 'lobby', game: null }
  }
}

/** When the room next needs a `tick` (ms since the epoch), or `null` if nothing is pending. */
export function nextTick(state: RoomState): number | null {
  const times: number[] = []
  for (const m of state.members) {
    if (m.offlineSince === null) continue
    times.push(m.offlineSince + REMOVE_AFTER_MS)
    if (m.id === state.hostId && state.members.some((o) => o.connected)) times.push(m.offlineSince + HOST_HANDOVER_MS)
  }
  const round = state.game?.round
  if (state.phase === 'playing' && round && !round.result && round.deadline !== null) times.push(round.deadline + DEADLINE_GRACE_MS)
  return times.length > 0 ? Math.min(...times) : null
}

// ---- What each member gets to see ----

export interface MemberView {
  id: string
  name: string
  color: string
  connected: boolean
}

export interface RoundView {
  number: number
  placeId: string
  category: Category
  playerIds: string[]
  deadline: number | null
  /** Who has submitted; their circles stay secret until the reveal. */
  submittedIds: string[]
  /** The viewer's own placed circle, so a reload keeps it. */
  myDraft: Circle | null
  /** The viewer's own submitted circle. */
  mySubmission: Circle | null
  result: OnlineResult | null
  readyIds: string[]
  /** Who the ready check waits for. */
  readyRequired: string[]
}

export interface RoomView {
  code: string
  /** The viewer's member ID. */
  you: string
  hostId: string | null
  members: MemberView[]
  settings: Settings
  phase: RoomState['phase']
  game: { players: Player[]; round: RoundView } | null
}

/** The room as `memberId` may see it: no tokens, and nobody else's circles before the reveal. */
export function roomView(state: RoomState, memberId: string): RoomView {
  const game = state.game
  let gameView: RoomView['game'] = null
  if (game) {
    const { round } = game
    gameView = {
      players: game.players,
      round: {
        number: round.number,
        placeId: round.placeId,
        category: round.category,
        playerIds: round.playerIds,
        deadline: round.deadline,
        submittedIds: round.playerIds.filter((id) => round.submitted[id]),
        myDraft: round.drafts[memberId] ?? null,
        mySubmission: round.submitted[memberId] ?? null,
        result: round.result,
        readyIds: round.readyIds,
        readyRequired: readyRequired(state),
      },
    }
  }
  return {
    code: state.code,
    you: memberId,
    hostId: state.hostId,
    members: state.members.map(({ id, name, color, connected }) => ({ id, name, color, connected })),
    settings: state.settings,
    phase: state.phase,
    game: gameView,
  }
}
