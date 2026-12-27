import { describe, expect, it } from 'vitest'
import type { Circle } from '../game/types'
import { loadDraft, saveDraft } from './session'

const memoryStore = () => {
  const items = new Map<string, string>()
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  }
}

const CIRCLE: Circle = { center: [10, 50], radiusKm: 321 }

describe('placed circle on the device', () => {
  it('comes back for the same round of the same room only', () => {
    const store = memoryStore()
    saveDraft({ code: 'K7QX', round: 2 }, CIRCLE, store)
    expect(loadDraft({ code: 'K7QX', round: 2 }, store)).toEqual(CIRCLE)
    expect(loadDraft({ code: 'K7QX', round: 3 }, store)).toBeNull()
    expect(loadDraft({ code: 'AAAA', round: 2 }, store)).toBeNull()
  })

  it('is forgotten when cleared, and survives broken storage', () => {
    const store = memoryStore()
    saveDraft({ code: 'K7QX', round: 1 }, CIRCLE, store)
    saveDraft({ code: 'K7QX', round: 1 }, null, store)
    expect(loadDraft({ code: 'K7QX', round: 1 }, store)).toBeNull()
    store.setItem('eingekreist.draft', '{not json')
    expect(loadDraft({ code: 'K7QX', round: 1 }, store)).toBeNull()
  })
})
