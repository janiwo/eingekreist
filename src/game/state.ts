import type { MultiPolygon, Polygon } from 'geojson'
import { roundRadiusKm } from '../geo/circle'
import { circleHits } from '../geo/hitTest'
import { drawPlace, type PlacePool } from './draw'
import type { RngState } from './rng'
import { gameWinner, isSuddenDeath, leaders, roundWinners } from './scoring'
import {
  CATEGORIES,
  DEFAULT_SETTINGS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Category,
  type Circle,
  type Player,
  type Settings,
} from './types'

/** Player colors, in the order they are handed out. Chosen to stand out on land and sea. */
export const PLAYER_COLORS = [
  '#e53935',
  '#fb8c00',
  '#fdd835',
  '#43a047',
  '#00acc1',
  '#8e24aa',
  '#d81b60',
  '#212121',
] as const

export const isPlayerColor = (color: string): boolean => (PLAYER_COLORS as readonly string[]).includes(color)

export const MIN_TARGET_SCORE = 1
export const MAX_TARGET_SCORE = 99

/** Default name for the player in row `n` (1-based); supplied by the UI, which owns the texts. */
export type DefaultName = (n: number) => string

/** Names of players left unnamed. The same in every language: "Player" is common in German too. */
export const defaultPlayerName: DefaultName = (n) => `Player ${n}`

/**
 * The name a setup player plays under: the typed name, or the default name for their row
 * (`index` is 0-based) if they left it empty.
 */
export function playerName(player: PlayerDraft, index: number, defaultName: DefaultName): string {
  return player.name.trim() || defaultName(index + 1)
}

export type PlayerDraft = Omit<Player, 'score'>

export interface SetupState {
  phase: 'setup'
  /** Names as typed; an empty name stands for the default name of the player's row. */
  players: PlayerDraft[]
  settings: Settings
}

/**
 * How a turn ended. A circle placed when time runs out is submitted automatically and counts
 * as `submitted`; `timedOut` means time ran out without a circle.
 */
export type TurnOutcome = 'submitted' | 'timedOut'

export interface Turn {
  playerId: string
  outcome: TurnOutcome
  /** Set exactly when the outcome is `submitted`. */
  circle: Circle | null
}

export interface Round {
  /** 1-based. */
  number: number
  placeId: string
  category: Category
  /**
   * Who plays this round, in player order: everyone, or in sudden death only the players tied
   * on top. The starting player is the same every round (unless they are out).
   */
  playerIds: string[]
  /**
   * Finished turns, in `playerIds` order. The player on turn is `playerIds[turns.length]`;
   * once every player of the round has had a turn, the round is over.
   */
  turns: Turn[]
  /**
   * When the player on turn tapped „Start“ (ms since the epoch), so a reload keeps the timer
   * running; `null` while the handover screen is shown.
   */
  turnStartedAt: number | null
  /**
   * The circle the player on turn has placed so far, if any. Part of the saved game, so a
   * reload mid-turn keeps it; cleared when the turn ends.
   */
  draft: Circle | null
  /** Set once every player has had a turn and the round has been scored (the reveal). */
  result: RoundResult | null
}

export interface RoundResult {
  /** Players whose circle touched the place. */
  hitIds: string[]
  /** Players who got a point: the smallest hitting circle(s). Empty if nobody hit. */
  winnerIds: string[]
  /** This was the last round: someone leads alone at the target score, or no places are left. */
  gameOver: boolean
}

export interface PlayingState {
  phase: 'playing'
  players: Player[]
  settings: Settings
  /** PRNG state for the next draw. */
  rng: RngState
  /** Every place drawn so far in this game, including the current one. */
  usedPlaceIds: string[]
  round: Round
}

/** The game is over: someone reached the target score alone (or the places ran out). */
export interface FinishedState {
  phase: 'finished'
  players: Player[]
  settings: Settings
  /** Number of rounds played. */
  rounds: number
}

export type GameState = SetupState | PlayingState | FinishedState

export type GameAction =
  | { type: 'addPlayer' }
  | { type: 'removePlayer'; id: string }
  | { type: 'renamePlayer'; id: string; name: string }
  | { type: 'setPlayerColor'; id: string; color: string }
  | { type: 'updateSettings'; settings: Partial<Omit<Settings, 'categories'>> }
  | { type: 'toggleCategory'; category: Category }
  | { type: 'start'; pool: PlacePool; seed: RngState }
  /** The player on turn tapped the handover screen; `now` in ms since the epoch. */
  | { type: 'startTurn'; now: number }
  /** The player placed or changed their circle. */
  | { type: 'setDraft'; circle: Circle }
  /** Submits the placed circle. */
  | { type: 'submitTurn' }
  /** The timer ran out: a placed circle gets submitted, otherwise the turn is not submitted. */
  | { type: 'timeUp'; now: number }
  /** Every player has had a turn: scores the round against the place's area. */
  | { type: 'reveal'; geometry: Polygon | MultiPolygon; pool: PlacePool }
  /** After the reveal: the next round, or the end of the game. */
  | { type: 'nextRound'; pool: PlacePool }
  /** After the game: a new game with the same players and settings. */
  | { type: 'playAgain'; pool: PlacePool; seed: RngState }
  /** Abandons whatever is going on and returns to the setup, keeping the players and settings. */
  | { type: 'newGame' }

export function createSetup(): SetupState {
  let players: PlayerDraft[] = []
  for (let i = 0; i < MIN_PLAYERS; i++) players = withNewPlayer(players)
  return { phase: 'setup', players, settings: { ...DEFAULT_SETTINGS } }
}

/** The first player color nobody in `players` has yet (the first color once all are taken). */
export function firstFreeColor(players: readonly Pick<Player, 'color'>[]): string {
  const taken = new Set(players.map((p) => p.color))
  return PLAYER_COLORS.find((c) => !taken.has(c)) ?? PLAYER_COLORS[0]
}

/** Adds an unnamed player with the lowest free ID `p<n>` and the first free color. */
function withNewPlayer(players: PlayerDraft[]): PlayerDraft[] {
  const ids = new Set(players.map((p) => p.id))
  let n = 1
  while (ids.has(`p${n}`)) n++
  return [...players, { id: `p${n}`, name: '', color: firstFreeColor(players) }]
}

/**
 * A finished or abandoned game's players and settings, as a setup to start the next game from.
 * Names that are just their row's default name become empty again, so they follow the row.
 */
function setupFrom({ players, settings }: PlayingState | FinishedState, defaultName: DefaultName): SetupState {
  return {
    phase: 'setup',
    players: players.map(({ id, name, color }, i) => ({ id, name: name === defaultName(i + 1) ? '' : name, color })),
    settings,
  }
}

export type SetupProblem = 'duplicateName'

/** What keeps the setup from being started; empty when it can start. */
export function setupProblems(setup: SetupState, defaultName: DefaultName): SetupProblem[] {
  const names = setup.players.map((p, i) => playerName(p, i, defaultName).toLowerCase())
  return new Set(names).size < names.length ? ['duplicateName'] : []
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** `settings` with `changes` applied, kept within their limits. */
export function withSettings(settings: Settings, changes: Partial<Omit<Settings, 'categories'>>): Settings {
  const s = { ...settings, ...changes }
  s.targetScore = clamp(Math.round(s.targetScore) || MIN_TARGET_SCORE, MIN_TARGET_SCORE, MAX_TARGET_SCORE)
  if (s.turnSeconds !== null && !(s.turnSeconds > 0)) s.turnSeconds = DEFAULT_SETTINGS.turnSeconds
  return s
}

/** `settings` with `category` switched on or off; the last active category stays on. */
export function withCategoryToggled(settings: Settings, category: Category): Settings {
  const active = settings.categories
  const on = active.includes(category)
  if (on && active.length === 1) return settings // at least one stays active
  // Kept in canonical order.
  const categories = CATEGORIES.filter((c) => (c === category ? !on : active.includes(c)))
  return { ...settings, categories }
}

function reduceSetup(state: SetupState, action: GameAction, defaultName: DefaultName): GameState {
  switch (action.type) {
    case 'addPlayer':
      if (state.players.length >= MAX_PLAYERS) return state
      return { ...state, players: withNewPlayer(state.players) }

    case 'removePlayer':
      if (state.players.length <= MIN_PLAYERS) return state
      return { ...state, players: state.players.filter((p) => p.id !== action.id) }

    case 'renamePlayer':
      return {
        ...state,
        players: state.players.map((p) => (p.id === action.id ? { ...p, name: action.name } : p)),
      }

    case 'setPlayerColor': {
      const me = state.players.find((p) => p.id === action.id)
      if (!me || !isPlayerColor(action.color)) return state
      // Colors stay unique: whoever had the color gets the old one.
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === me.id
            ? { ...p, color: action.color }
            : p.color === action.color
              ? { ...p, color: me.color }
              : p,
        ),
      }
    }

    case 'updateSettings':
      return { ...state, settings: withSettings(state.settings, action.settings) }

    case 'toggleCategory': {
      const settings = withCategoryToggled(state.settings, action.category)
      return settings === state.settings ? state : { ...state, settings }
    }

    case 'start': {
      if (setupProblems(state, defaultName).length > 0) return state
      const draw = drawPlace(action.pool, state.settings.categories, [], action.seed)
      if (!draw) return state
      return {
        phase: 'playing',
        players: state.players.map((p, i) => ({ ...p, name: playerName(p, i, defaultName), score: 0 })),
        settings: state.settings,
        rng: draw.rng,
        usedPlaceIds: [draw.placeId],
        round: newRound(1, draw.placeId, draw.category, state.players.map((p) => p.id)),
      }
    }

    default:
      return state
  }
}

function newRound(number: number, placeId: string, category: Category, playerIds: string[]): Round {
  return { number, placeId, category, playerIds, turns: [], turnStartedAt: null, draft: null, result: null }
}

/** The player whose turn it is, or `null` once every player of the round has had a turn. */
export function playerOnTurn(state: PlayingState): Player | null {
  const id = state.round.playerIds[state.round.turns.length]
  return state.players.find((p) => p.id === id) ?? null
}

/**
 * Who plays the next round. In sudden death only the players tied on top go on; everyone
 * behind them is out for good, since they don't play and so can't catch up.
 */
export function nextPlayerIds({ players, settings }: Pick<PlayingState, 'players' | 'settings'>): string[] {
  const contenders = isSuddenDeath(players, settings.targetScore) ? leaders(players) : players
  return contenders.map((p) => p.id)
}

/** When the current turn's time runs out (ms since the epoch); `null` without a timer or before the turn started. */
export function turnDeadline(state: PlayingState): number | null {
  const { turnStartedAt } = state.round
  const { turnSeconds } = state.settings
  return turnStartedAt === null || turnSeconds === null ? null : turnStartedAt + turnSeconds * 1000
}

/** A circle that can be stored: finite coordinates on the globe, radius clamped and rounded like the editor's. */
export function validCircle({ center: [lng, lat], radiusKm }: Circle): Circle | null {
  if (![lng, lat, radiusKm].every(Number.isFinite) || Math.abs(lat) > 90) return null
  return { center: [lng, lat], radiusKm: roundRadiusKm(radiusKm) }
}

/** Who touched the place and who gets the point: the smallest hitting circle(s), nobody without a hit. */
export function scoreTurns(turns: readonly Turn[], geometry: Polygon | MultiPolygon): Pick<RoundResult, 'hitIds' | 'winnerIds'> {
  const hits = turns.flatMap(({ playerId, circle }) =>
    circle && circleHits(circle, geometry) ? [{ playerId, radiusKm: circle.radiusKm }] : [],
  )
  return { hitIds: hits.map((h) => h.playerId), winnerIds: roundWinners(hits) }
}

function endTurn(state: PlayingState, player: Player, outcome: TurnOutcome, circle: Circle | null): PlayingState {
  const turn: Turn = { playerId: player.id, outcome, circle }
  return { ...state, round: { ...state.round, turns: [...state.round.turns, turn], turnStartedAt: null, draft: null } }
}

function finish(state: PlayingState): FinishedState {
  return { phase: 'finished', players: state.players, settings: state.settings, rounds: state.round.number }
}

/** After every turn of the round: the reveal, then the next round. */
function reduceRoundOver(state: PlayingState, action: GameAction): GameState {
  const { round } = state
  switch (action.type) {
    case 'reveal': {
      if (round.result) return state
      const { hitIds, winnerIds } = scoreTurns(round.turns, action.geometry)
      const players = state.players.map((p) => (winnerIds.includes(p.id) ? { ...p, score: p.score + 1 } : p))
      const gameOver =
        gameWinner(players, state.settings.targetScore) !== null ||
        // Every place has been played: the game ends with the standings as they are.
        drawPlace(action.pool, state.settings.categories, state.usedPlaceIds, state.rng) === null
      return {
        ...state,
        players,
        round: { ...round, result: { hitIds, winnerIds, gameOver } },
      }
    }

    case 'nextRound': {
      if (!round.result) return state
      const draw = round.result.gameOver
        ? null
        : drawPlace(action.pool, state.settings.categories, state.usedPlaceIds, state.rng)
      if (!draw) return finish(state)
      return {
        ...state,
        rng: draw.rng,
        usedPlaceIds: [...state.usedPlaceIds, draw.placeId],
        round: newRound(round.number + 1, draw.placeId, draw.category, nextPlayerIds(state)),
      }
    }

    default:
      return state
  }
}

function reducePlaying(state: PlayingState, action: GameAction): GameState {
  const player = playerOnTurn(state)
  if (!player) return reduceRoundOver(state, action)
  if (action.type === 'startTurn') {
    if (state.round.turnStartedAt !== null) return state
    return { ...state, round: { ...state.round, turnStartedAt: action.now } }
  }
  // Everything else needs a running turn.
  if (state.round.turnStartedAt === null) return state

  const { draft } = state.round

  switch (action.type) {
    case 'setDraft': {
      const circle = validCircle(action.circle)
      return circle ? { ...state, round: { ...state.round, draft: circle } } : state
    }

    case 'submitTurn':
      return draft ? endTurn(state, player, 'submitted', draft) : state

    case 'timeUp': {
      // Only counts once the time is really up (and there is a timer at all).
      const deadline = turnDeadline(state)
      if (deadline === null || action.now < deadline) return state
      return draft ? endTurn(state, player, 'submitted', draft) : endTurn(state, player, 'timedOut', null)
    }

    default:
      return state
  }
}

/**
 * The game's state machine. `defaultName` names new players; it comes from the UI, which owns
 * the texts, and is bound here so that actions stay plain data.
 */
export function createGameReducer(defaultName: DefaultName) {
  return function gameReducer(state: GameState, action: GameAction): GameState {
    if (action.type === 'newGame') return state.phase === 'setup' ? state : setupFrom(state, defaultName)
    switch (state.phase) {
      case 'setup':
        return reduceSetup(state, action, defaultName)
      case 'playing':
        return reducePlaying(state, action)
      case 'finished':
        return action.type === 'playAgain' ? reduceSetup(setupFrom(state, defaultName), { ...action, type: 'start' }, defaultName) : state
    }
  }
}
