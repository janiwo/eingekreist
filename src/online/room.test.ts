import type { Polygon } from 'geojson'
import { describe, expect, it } from 'vitest'
import type { Circle } from '../game/types'
import {
  createRoom,
  DEADLINE_GRACE_MS,
  HOST_HANDOVER_MS,
  join,
  nextTick,
  readyRequired,
  reduceRoom,
  REMOVE_AFTER_MS,
  roomView,
  type RoomAction,
  type RoomContext,
  type RoomState,
} from './room'

/** A 2° square around [lng, 0]. */
const square = (lng: number): Polygon => ({
  type: 'Polygon',
  coordinates: [[[lng - 1, -1], [lng + 1, -1], [lng + 1, 1], [lng - 1, 1], [lng - 1, -1]]],
})
const PLACES = { a: 0, b: 20, c: 40, d: 60, e: 80 } as const
const ctx: RoomContext = {
  pool: { country: Object.keys(PLACES) },
  geometry: (id) => (id in PLACES ? square(PLACES[id as keyof typeof PLACES]) : undefined),
  seed: () => 42,
}

const T0 = 1_000_000
const hitOf = (state: RoomState, radiusKm = 100): Circle => ({
  center: [PLACES[state.game!.round.placeId as keyof typeof PLACES], 0],
  radiusKm,
})
const MISS: Circle = { center: [-150, -60], radiusKm: 1 }

const run = (state: RoomState, ...actions: RoomAction[]) => actions.reduce((s, a) => reduceRoom(s, a, ctx), state)
const joinAs = (name: string, color = '#e53935', now = T0): RoomAction => ({ type: 'join', token: `token-of-${name}-xxxxxxxx`, name, color, now })

/** A room with Anna (host), Ben and Cleo in the lobby. */
function lobby(names = ['Anna', 'Ben', 'Cleo']): RoomState {
  return run(createRoom('K7QX'), ...names.map((n) => joinAs(n)))
}

/** The same room right after the host started, without a time limit unless `turnSeconds` is given. */
function started(turnSeconds: number | null = null, names?: string[]): RoomState {
  return run(lobby(names), { type: 'updateSettings', memberId: 'p1', settings: { turnSeconds } }, { type: 'start', memberId: 'p1', now: T0 })
}

const submit = (memberId: string, circle: Circle, now = T0): RoomAction => ({ type: 'submit', memberId, circle, now })
const ready = (memberId: string, now = T0): RoomAction => ({ type: 'ready', memberId, now })

describe('joining', () => {
  it('makes the first member the host and gives everyone a free color', () => {
    const s = lobby()
    expect(s.hostId).toBe('p1')
    expect(s.members.map((m) => m.id)).toEqual(['p1', 'p2', 'p3'])
    expect(new Set(s.members.map((m) => m.color)).size).toBe(3)
    expect(s.members[0].color).toBe('#e53935') // asked for and free
  })

  it('names unnamed members „Player N“ and refuses a name that is taken', () => {
    const s = run(createRoom('K7QX'), joinAs(''), joinAs('  '))
    expect(s.members.map((m) => m.name)).toEqual(['Player 1', 'Player 2'])
    expect(join(s, { ...(joinAs('player 1') as Extract<RoomAction, { type: 'join' }>), token: 'another-token-xxxxxx' })).toEqual({ error: 'nameTaken' })
  })

  it('takes a known token back into its seat, even mid-game', () => {
    const s = run(started(), { type: 'disconnect', memberId: 'p2', now: T0 + 1000 })
    expect(s.members[1].connected).toBe(false)
    const back = join(s, joinAs('Whatever') as Extract<RoomAction, { type: 'join' }>)
    // The token is Whatever's, unknown: the game has started.
    expect(back).toEqual({ error: 'started' })
    const ben = join(s, joinAs('Ben', '#000', T0 + 2000) as Extract<RoomAction, { type: 'join' }>)
    expect('memberId' in ben && ben.memberId).toBe('p2')
    expect('state' in ben && ben.state.members[1]).toMatchObject({ connected: true, offlineSince: null, name: 'Ben' })
  })

  it('refuses a ninth member', () => {
    const s = lobby(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(join(s, joinAs('I') as Extract<RoomAction, { type: 'join' }>)).toEqual({ error: 'full' })
  })
})

describe('lobby', () => {
  it('lets only the host change the settings', () => {
    const s = run(lobby(), { type: 'updateSettings', memberId: 'p2', settings: { targetScore: 9 } })
    expect(s.settings.targetScore).toBe(5)
    const h = run(s, { type: 'updateSettings', memberId: 'p1', settings: { targetScore: 9, showBorders: false } }, { type: 'toggleCategory', memberId: 'p1', category: 'city' })
    expect(h.settings).toMatchObject({ targetScore: 9, showBorders: false })
    expect(h.settings.categories).not.toContain('city')
  })

  it('changes a color only to a free one', () => {
    const s = lobby()
    expect(run(s, { type: 'setColor', memberId: 'p2', color: s.members[0].color }).members[1].color).toBe(s.members[1].color)
    expect(run(s, { type: 'setColor', memberId: 'p2', color: '#212121' }).members[1].color).toBe('#212121')
  })

  it('starts only by the host and with at least two members', () => {
    expect(run(lobby(['Anna']), { type: 'start', memberId: 'p1', now: T0 }).phase).toBe('lobby')
    expect(run(lobby(), { type: 'start', memberId: 'p2', now: T0 }).phase).toBe('lobby')
    const s = started(60)
    expect(s.phase).toBe('playing')
    expect(s.game!.round).toMatchObject({ number: 1, playerIds: ['p1', 'p2', 'p3'], deadline: T0 + 60_000 })
  })
})

describe('a round', () => {
  it('keeps circles secret until everyone has submitted, then scores the smallest hit', () => {
    let s = run(started(), submit('p1', hitOf(started(), 300)), { type: 'draft', memberId: 'p2', circle: MISS })
    const benSees = roomView(s, 'p2').game!.round
    expect(benSees).toMatchObject({ submittedIds: ['p1'], mySubmission: null, myDraft: MISS, result: null })
    expect(JSON.stringify(roomView(s, 'p2'))).not.toContain('300')
    expect(JSON.stringify(roomView(s, 'p2'))).not.toContain('token')

    s = run(s, submit('p2', hitOf(s, 100)), submit('p3', MISS))
    const result = s.game!.round.result!
    expect(result.hitIds).toEqual(['p1', 'p2'])
    expect(result.winnerIds).toEqual(['p2'])
    expect(s.game!.players.map((p) => p.score)).toEqual([0, 1, 0])
    expect(roomView(s, 'p3').game!.round.result!.turns.map((t) => t.circle?.radiusKm)).toEqual([300, 100, 1])
  })

  it('ignores a second submission and circles from players out of the round', () => {
    const s = started()
    const once = run(s, submit('p1', MISS), submit('p1', hitOf(s)))
    expect(once.game!.round.submitted.p1).toEqual(MISS)
  })

  it('submits placed circles when time runs out; without one the turn counts as not submitted', () => {
    let s = started(60)
    s = run(s, { type: 'draft', memberId: 'p1', circle: MISS }, submit('p2', MISS))
    const scoredAt = T0 + 60_000 + DEADLINE_GRACE_MS
    expect(nextTick(s)).toBe(scoredAt)
    expect(run(s, { type: 'tick', now: scoredAt - 1 }).game!.round.result).toBeNull()
    // A circle still on its way when the device's timer ran out counts.
    s = run(s, { type: 'draft', memberId: 'p1', circle: hitOf(s) }, { type: 'tick', now: scoredAt })
    expect(s.game!.round.result!.turns.map((t) => t.outcome)).toEqual(['submitted', 'submitted', 'timedOut'])
    expect(s.game!.round.result!.winnerIds).toEqual(['p1'])
  })
})

describe('ready check', () => {
  const revealed = () => {
    const s = started()
    return run(s, submit('p1', hitOf(s)), submit('p2', MISS), submit('p3', MISS))
  }

  it('starts the next round once every connected player is ready', () => {
    let s = run(revealed(), ready('p1'), ready('p2'))
    expect(s.game!.round.number).toBe(1)
    expect(roomView(s, 'p3').game!.round.readyIds).toEqual(['p1', 'p2'])
    s = run(s, ready('p3', T0 + 5000))
    expect(s.game!.round).toMatchObject({ number: 2, result: null, readyIds: [] })
    expect(s.game!.usedPlaceIds).toHaveLength(2)
  })

  it("doesn't wait for players who are offline", () => {
    let s = run(revealed(), ready('p1'), ready('p2'))
    s = run(s, { type: 'disconnect', memberId: 'p3', now: T0 + 1000 })
    expect(s.game!.round.number).toBe(2)
  })

  it('leaves players out in sudden death out of the check', () => {
    // Target 1: Anna and Ben both hit with the same radius.
    let s = run(lobby(), { type: 'updateSettings', memberId: 'p1', settings: { targetScore: 1, turnSeconds: null } }, { type: 'start', memberId: 'p1', now: T0 })
    s = run(s, submit('p1', hitOf(s)), submit('p2', hitOf(s)), submit('p3', MISS))
    expect(s.game!.round.result!.gameOver).toBe(false)
    expect(readyRequired(s)).toEqual(['p1', 'p2'])
    s = run(s, ready('p1'), ready('p2'))
    expect(s.game!.round.playerIds).toEqual(['p1', 'p2'])
    // Cleo watches: she can't draw.
    expect(run(s, submit('p3', MISS)).game!.round.submitted.p3).toBeUndefined()
  })

  it('ends the game after the last reveal, once everyone is ready', () => {
    let s = run(lobby(['Anna', 'Ben']), { type: 'updateSettings', memberId: 'p1', settings: { targetScore: 1, turnSeconds: null } }, { type: 'start', memberId: 'p1', now: T0 })
    s = run(s, submit('p1', hitOf(s)), submit('p2', MISS))
    expect(s.game!.round.result!.gameOver).toBe(true)
    s = run(s, ready('p1'), ready('p2'))
    expect(s.phase).toBe('finished')
    // The host starts over; everyone's score is back to zero.
    s = run(s, { type: 'playAgain', memberId: 'p1', now: T0 })
    expect(s.phase).toBe('playing')
    expect(s.game!.players.map((p) => p.score)).toEqual([0, 0])
  })
})

describe('connections', () => {
  it('removes a member offline for 60 s, and their score with them', () => {
    let s = run(started(), { type: 'disconnect', memberId: 'p3', now: T0 })
    expect(nextTick(s)).toBe(T0 + REMOVE_AFTER_MS)
    s = run(s, { type: 'tick', now: T0 + REMOVE_AFTER_MS - 1 })
    expect(s.members).toHaveLength(3)
    s = run(s, { type: 'tick', now: T0 + REMOVE_AFTER_MS })
    expect(s.members.map((m) => m.id)).toEqual(['p1', 'p2'])
    expect(s.game!.players.map((p) => p.id)).toEqual(['p1', 'p2'])
    expect(s.game!.round.playerIds).toEqual(['p1', 'p2'])
  })

  it('scores the round when the removed player was the last one missing', () => {
    let s = started()
    s = run(s, submit('p1', hitOf(s)), submit('p2', MISS), { type: 'disconnect', memberId: 'p3', now: T0 })
    s = run(s, { type: 'tick', now: T0 + REMOVE_AFTER_MS })
    expect(s.game!.round.result!.winnerIds).toEqual(['p1'])
  })

  it('ends the game at the reveal when a leaver in sudden death leaves one leader', () => {
    // Target 1: Anna and Ben tie on top, Cleo is out. Ben leaves at the reveal: Anna has won.
    let s = run(lobby(), { type: 'updateSettings', memberId: 'p1', settings: { targetScore: 1, turnSeconds: null } }, { type: 'start', memberId: 'p1', now: T0 })
    s = run(s, submit('p1', hitOf(s)), submit('p2', hitOf(s)), submit('p3', MISS))
    s = run(s, { type: 'leave', memberId: 'p2', now: T0 })
    expect(s.game!.round.result!.gameOver).toBe(true)
    expect(readyRequired(s)).toEqual(['p1', 'p3'])
    s = run(s, ready('p1'), ready('p3'))
    expect(s.phase).toBe('finished')
  })

  it('ends the game when fewer than two players are left', () => {
    const s = run(started(null, ['Anna', 'Ben']), { type: 'leave', memberId: 'p2', now: T0 })
    expect(s.phase).toBe('finished')
    expect(s.game!.players.map((p) => p.name)).toEqual(['Anna'])
  })

  it('hands the host role on after 30 s offline, to the next member who is online', () => {
    let s = run(lobby(), { type: 'disconnect', memberId: 'p1', now: T0 }, { type: 'disconnect', memberId: 'p2', now: T0 })
    expect(nextTick(s)).toBe(T0 + HOST_HANDOVER_MS)
    s = run(s, { type: 'tick', now: T0 + HOST_HANDOVER_MS })
    expect(s.hostId).toBe('p3')
  })

  it('passes the host role on right away when the host leaves', () => {
    expect(run(lobby(), { type: 'leave', memberId: 'p1', now: T0 }).hostId).toBe('p2')
  })

  it('needs no tick while everyone is online and no timer runs', () => {
    expect(nextTick(started())).toBeNull()
  })
})

describe('after the game', () => {
  it('takes everyone back to the lobby on „New game“ (host only)', () => {
    let s = run(started(null, ['Anna', 'Ben']), { type: 'leave', memberId: 'p2', now: T0 }, joinAs('Ben'))
    // Ben left; joining again only works in the lobby.
    expect(s.members).toHaveLength(1)
    s = run(s, { type: 'toLobby', memberId: 'p1' }, joinAs('Ben'))
    expect(s).toMatchObject({ phase: 'lobby', game: null })
    expect(s.members.map((m) => m.name)).toEqual(['Anna', 'Ben'])
  })
})
