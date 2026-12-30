import { describe, expect, it } from 'vitest'
import { CODE_ALPHABET, normalizeCode, randomCode } from './code'
import { parseClientMessage } from './protocol'

describe('room codes', () => {
  it('are four characters from an alphabet without lookalikes', () => {
    for (const c of '0O1IL5S8B2Z') expect(CODE_ALPHABET).not.toContain(c)
    let r = 0
    const code = randomCode(() => (r = (r + 0.37) % 1))
    expect(code).toHaveLength(4)
    expect(normalizeCode(code)).toBe(code)
  })

  it('accept lower case and spaces, and refuse everything else', () => {
    expect(normalizeCode(' k7 qx ')).toBe('K7QX')
    expect(normalizeCode('K0QX')).toBeNull()
    expect(normalizeCode('K7Q')).toBeNull()
  })
})

describe('parseClientMessage', () => {
  it('reads valid messages', () => {
    expect(parseClientMessage('{"type":"ready"}')).toEqual({ type: 'ready' })
    expect(parseClientMessage(JSON.stringify({ type: 'submit', circle: { center: [1, 2], radiusKm: 3 }, extra: 1 }))).toEqual({
      type: 'submit',
      circle: { center: [1, 2], radiusKm: 3 },
    })
    expect(parseClientMessage(JSON.stringify({ type: 'updateSettings', settings: { turnSeconds: null, bogus: 1 } }))).toEqual({
      type: 'updateSettings',
      settings: { turnSeconds: null },
    })
  })

  it('refuses malformed ones', () => {
    for (const raw of [
      'not json',
      '[]',
      '{"type":"nope"}',
      '{"type":"draft","circle":{"center":[1],"radiusKm":3}}',
      '{"type":"toggleCategory","category":"planet"}',
      '{"type":"join","token":"short","name":"A","color":"#fff"}',
      '{"type":"updateSettings","settings":{"targetScore":"5"}}',
    ]) {
      expect(parseClientMessage(raw), raw).toBeNull()
    }
  })
})
