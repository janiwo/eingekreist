import type { GameState, PlayingState } from './state'
import { CATEGORIES, MAX_RADIUS_KM, type Circle } from './types'

export const STORAGE_KEY = 'eingekreist.game'
/**
 * Bump whenever the shape of `GameState` changes: saved games of another version are dropped
 * rather than checked field by field.
 */
const VERSION = 6
/** The version before events came in; its games are still loaded (see `withEvents`). */
const VERSION_WITHOUT_EVENTS = 5

interface Stored {
  version: number
  state: GameState
}

const PHASES: readonly string[] = ['setup', 'playing', 'finished'] satisfies GameState['phase'][]

/** The saved game, or `null` if there is none or it can't be used. Never throws. */
export function loadGame(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): GameState | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as Partial<Stored>
    const known = stored.version === VERSION || stored.version === VERSION_WITHOUT_EVENTS
    if (!known || !stored.state || !PHASES.includes(stored.state.phase)) return null
    const state = stored.version === VERSION_WITHOUT_EVENTS ? withEvents(stored.state) : stored.state
    // Categories index the UI's texts; an unknown one would crash every render.
    const categories = state.phase === 'playing' ? [...state.settings.categories, state.round.category] : state.settings.categories
    if (categories.length === 0 || !categories.every((c) => CATEGORIES.includes(c))) return null
    return state.phase === 'playing' ? withinMaxRadius(withoutPasses(state)) : state
  } catch {
    return null
  }
}

/**
 * Events are on by default, also for players who had every category on before events came in.
 * Whoever had switched some off keeps their choice.
 */
function withEvents<S extends GameState>(state: S): S {
  const hadAll = CATEGORIES.every((c) => c === 'event' || state.settings.categories.includes(c))
  return hadAll ? { ...state, settings: { ...state.settings, categories: [...CATEGORIES] } } : state
}

/**
 * Turns saved before "Pass" was removed: a pass ended the turn without a circle, which is what
 * `timedOut` means now.
 */
function withoutPasses(state: PlayingState): PlayingState {
  const turns = state.round.turns.map((t) => ((t.outcome as string) === 'passed' ? { ...t, outcome: 'timedOut' as const } : t))
  return { ...state, round: { ...state.round, turns } }
}

/**
 * Circles saved before the maximum radius came in, shrunk to it. A round that is already
 * scored keeps its circles, so its results still match them.
 */
function withinMaxRadius(state: PlayingState): PlayingState {
  const { round } = state
  if (round.result) return state
  const shrink = (c: Circle | null) => (c && c.radiusKm > MAX_RADIUS_KM ? { ...c, radiusKm: MAX_RADIUS_KM } : c)
  const turns = round.turns.map((t) => ({ ...t, circle: shrink(t.circle) }))
  return { ...state, round: { ...round, turns, draft: shrink(round.draft) } }
}

/** Saves the game; failures (private mode, quota) are ignored, the game just won't survive a reload. */
export function saveGame(state: GameState, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, state } satisfies Stored))
  } catch {
    // ignore
  }
}
