import { CATEGORIES, type Category, type Circle, type Settings } from '../game/types'
import type { JoinError, RoomView } from './room'

/**
 * Messages between a device and its room over the WebSocket at `/api/rooms/<code>/ws`. Every
 * message is one JSON object with a `type`.
 */

/** Device → room. The first message must be `join`. */
export type ClientMessage =
  | { type: 'join'; token: string; name: string; color: string }
  | { type: 'setColor'; color: string }
  | { type: 'updateSettings'; settings: Partial<Omit<Settings, 'categories'>> }
  | { type: 'toggleCategory'; category: Category }
  | { type: 'start' }
  /** The circle placed when this device's time ran out; it counts as submitted. */
  | { type: 'draft'; circle: Circle }
  | { type: 'submit'; circle: Circle }
  | { type: 'ready' }
  | { type: 'playAgain' }
  | { type: 'toLobby' }
  | { type: 'leave' }

/** Why a device can't be in the room: the join errors, or the room doesn't exist (any more). */
export type RoomError = JoinError | 'notFound'

/** Room → device. */
export type ServerMessage =
  /** The room as this device may see it; `now` is the server's clock, for the timer. */
  | { type: 'state'; view: RoomView; now: number }
  /** The device can't (or can no longer) be in the room; the connection closes. */
  | { type: 'error'; error: RoomError }
  /** The member left or was removed for being offline too long; the connection closes. */
  | { type: 'removed' }

/** Close codes of the room's WebSocket (4000–4999 are free for applications). After these the device stays out. */
export const CLOSE = { removed: 4000, replaced: 4001, refused: 4002 } as const
const FINAL_CLOSE_CODES: readonly number[] = Object.values(CLOSE)
/** Whether reconnecting after this close code is pointless. */
export const isFinalClose = (code: number) => FINAL_CLOSE_CODES.includes(code)

export const API_ROOMS = '/api/rooms'
export const roomSocketPath = (code: string) => `${API_ROOMS}/${code}/ws`

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown, max = 100): v is string => typeof v === 'string' && v.length <= max

function parseCircle(v: unknown): Circle | null {
  if (!isObject(v) || !Array.isArray(v.center) || v.center.length !== 2) return null
  const [lng, lat] = v.center as unknown[]
  if (typeof lng !== 'number' || typeof lat !== 'number' || typeof v.radiusKm !== 'number') return null
  return { center: [lng, lat], radiusKm: v.radiusKm }
}

function parseSettings(v: unknown): Partial<Omit<Settings, 'categories'>> | null {
  if (!isObject(v)) return null
  const out: Partial<Omit<Settings, 'categories'>> = {}
  if ('targetScore' in v) {
    if (typeof v.targetScore !== 'number') return null
    out.targetScore = v.targetScore
  }
  if ('turnSeconds' in v) {
    if (v.turnSeconds !== null && typeof v.turnSeconds !== 'number') return null
    out.turnSeconds = v.turnSeconds
  }
  if ('showBorders' in v) {
    if (typeof v.showBorders !== 'boolean') return null
    out.showBorders = v.showBorders
  }
  return out
}

/**
 * A device's message, checked field by field (it comes from anyone on the internet), or `null`
 * if it isn't one. Values are only checked for their type here; the room's rules check the rest.
 */
export function parseClientMessage(raw: string): ClientMessage | null {
  let msg: unknown
  try {
    msg = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(msg)) return null
  switch (msg.type) {
    case 'join':
      return isString(msg.token, 64) && msg.token.length >= 16 && isString(msg.name) && isString(msg.color, 16)
        ? { type: 'join', token: msg.token, name: msg.name, color: msg.color }
        : null
    case 'setColor':
      return isString(msg.color, 16) ? { type: 'setColor', color: msg.color } : null
    case 'updateSettings': {
      const settings = parseSettings(msg.settings)
      return settings && { type: 'updateSettings', settings }
    }
    case 'toggleCategory':
      return CATEGORIES.includes(msg.category as Category) ? { type: 'toggleCategory', category: msg.category as Category } : null
    case 'draft':
    case 'submit': {
      const circle = parseCircle(msg.circle)
      return circle && { type: msg.type, circle }
    }
    case 'start':
    case 'ready':
    case 'playAgain':
    case 'toLobby':
    case 'leave':
      return { type: msg.type }
    default:
      return null
  }
}
