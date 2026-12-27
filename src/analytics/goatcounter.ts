import type { GameState } from '../game/state'
import { SITE_URL } from '../meta/site'
import type { RoomView } from '../online/room'

/**
 * Privacy-friendly visitor statistics via GoatCounter (no cookies, no device storage).
 * Page views are counted by GoatCounter's script itself; game events go through `trackEvent`.
 * Dashboard: https://eingekreist.goatcounter.com/
 */
const ENDPOINT = 'https://eingekreist.goatcounter.com/count'
const SCRIPT_URL = 'https://gc.zgo.at/count.js'
/** Only the live site counts: never dev, e2e tests, screenshots or `npm run preview`. */
const LIVE_HOST = new URL(SITE_URL).hostname

interface GoatCounter {
  count(vars: { path: string; title?: string; event?: boolean; no_session?: boolean }): void
}

declare global {
  interface Window {
    goatcounter?: GoatCounter
  }
}

/** Loads GoatCounter's script on the live site; does nothing anywhere else. */
export function initAnalytics(isProd = import.meta.env.PROD, host = location.hostname) {
  if (!isProd || host !== LIVE_HOST) return
  const script = document.createElement('script')
  script.async = true
  script.src = SCRIPT_URL
  script.dataset.goatcounter = ENDPOINT
  document.head.append(script)
}

/**
 * Counts an event. A no-op if the script isn't loaded (other hosts, ad blockers, still loading).
 * `no_session` makes every event count; otherwise GoatCounter counts each path once per visit.
 */
export function trackEvent(path: string) {
  window.goatcounter?.count({ path, event: true, no_session: true })
}

/**
 * The event for a change of game phase, or `null`. Only transitions count, so restoring a
 * saved game on reload sends nothing. No details in the name: each name is a dashboard row.
 */
export function gameEvent(prev: GameState['phase'], next: GameState): string | null {
  if (prev !== 'playing' && next.phase === 'playing') return 'game-started'
  if (prev === 'playing' && next.phase === 'finished') return 'game-finished'
  return null
}

/**
 * The same for an online room, as seen by this device: its own event names, so online games can
 * be told apart. `prev` is `null` before the first state (a reload sends nothing).
 */
export function onlineGameEvent(prev: RoomView['phase'] | null, next: RoomView['phase']): string | null {
  if (prev !== null && prev !== 'playing' && next === 'playing') return 'game-started/online'
  if (prev === 'playing' && next === 'finished') return 'game-finished/online'
  return null
}
