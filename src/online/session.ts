import { isPlayerColor, PLAYER_COLORS } from '../game/state'
import type { Circle } from '../game/types'
import { normalizeCode } from './code'

/**
 * What a device remembers about online play, in `localStorage`: its token (who it is in every
 * room), the name and color it joins with, and the room it is in (so a reload goes back there).
 * Never throws: without storage, online play works until the next reload.
 */

const TOKEN_KEY = 'eingekreist.device'
const PROFILE_KEY = 'eingekreist.profile'
const ROOM_KEY = 'eingekreist.room'
const DRAFT_KEY = 'eingekreist.draft'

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
    const color = p?.color && isPlayerColor(p.color) ? p.color : PLAYER_COLORS[4]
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

/**
 * Where a placed circle belongs: one round of one room. The place tells games apart: a new game in
 * the same room counts its rounds from 1 again.
 */
export interface DraftRound {
  code: string
  round: number
  placeId: string
}

/**
 * The circle placed in this round, so a reload keeps it. It stays on the device: the room only
 * gets it on submit or when time runs out.
 */
export function loadDraft({ code, round, placeId }: DraftRound, store = local()): Circle | null {
  try {
    const saved = JSON.parse(read(DRAFT_KEY, store) ?? 'null') as (DraftRound & { circle: Circle }) | null
    return saved?.code === code && saved.round === round && saved.placeId === placeId ? saved.circle : null
  } catch {
    return null
  }
}

export function saveDraft({ code, round, placeId }: DraftRound, circle: Circle | null, store = local()) {
  write(DRAFT_KEY, circle && JSON.stringify({ code, round, placeId, circle }), store)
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
