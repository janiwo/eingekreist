import { PLAYER_COLORS } from '../game/state'
import { normalizeCode } from './code'

/**
 * What a device remembers about online play, in `localStorage`: its token (who it is in every
 * room), the name and color it joins with, and the room it is in (so a reload goes back there).
 * Never throws: without storage, online play works until the next reload.
 */

const TOKEN_KEY = 'eingekreist.device'
const PROFILE_KEY = 'eingekreist.profile'
const ROOM_KEY = 'eingekreist.room'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const local = (): Store | undefined => globalThis.localStorage

function read(key: string, store = local()): string | null {
  try {
    return store?.getItem(key) ?? null
  } catch {
    return null
  }
}

function write(key: string, value: string | null, store = local()) {
  try {
    if (value === null) store?.removeItem(key)
    else store?.setItem(key, value)
  } catch {
    // Not remembered.
  }
}

let memoryToken: string | undefined

/** This device's secret token, created on first use. */
export function deviceToken(store = local()): string {
  const saved = read(TOKEN_KEY, store)
  if (saved && saved.length >= 16) return saved
  const token = (memoryToken ??= crypto.randomUUID())
  write(TOKEN_KEY, token, store)
  return token
}

export interface Profile {
  name: string
  color: string
}

/** The name and color this device joined with last time. */
export function loadProfile(store = local()): Profile {
  try {
    const p = JSON.parse(read(PROFILE_KEY, store) ?? 'null') as Partial<Profile> | null
    const color = (PLAYER_COLORS as readonly string[]).includes(p?.color ?? '') ? p!.color! : PLAYER_COLORS[4]
    return { name: typeof p?.name === 'string' ? p.name : '', color }
  } catch {
    return { name: '', color: PLAYER_COLORS[4] }
  }
}

export function saveProfile(profile: Profile, store = local()) {
  write(PROFILE_KEY, JSON.stringify(profile), store)
}

/** The room this device is in, if any. */
export function loadRoomCode(store = local()): string | null {
  return normalizeCode(read(ROOM_KEY, store) ?? '')
}

export function saveRoomCode(code: string | null, store = local()) {
  write(ROOM_KEY, code, store)
}

/** The query parameter of a shared room link: `?room=K7QX`. */
export const ROOM_PARAM = 'room'

/** The link that invites others to the room. */
export function roomLink(code: string, origin = location.origin): string {
  return `${origin}/?${ROOM_PARAM}=${code}`
}

/** A room code from the page's address (a shared link), or `null`. */
export function codeFromUrl(search = location.search): string | null {
  return normalizeCode(new URLSearchParams(search).get(ROOM_PARAM) ?? '')
}
