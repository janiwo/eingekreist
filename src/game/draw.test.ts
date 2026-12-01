import { describe, expect, it } from 'vitest'
import { drawPlace, poolOf, type PlacePool } from './draw'
import { nextRandom } from './rng'
import type { Category } from './types'

const pool: PlacePool = {
  country: Array.from({ length: 100 }, (_, i) => `country-${i}`),
  city: ['city-a', 'city-b'],
  water: ['water-a'],
}

/** A pool with the given number of places per category. */
function sized(sizes: Partial<Record<Category, number>>): PlacePool {
  return Object.fromEntries(
    Object.entries(sizes).map(([c, n]) => [c, Array.from({ length: n }, (_, i) => `${c}-${i}`)]),
  )
}

const DRAWS = 10_000
/** `toBeCloseTo` digits: within 0.016, about three standard deviations of a share. */
const CLOSE = 1.5

/** Share of every category among many independent draws. */
function shares(
  pool: PlacePool,
  categories: readonly Category[],
  used: readonly string[] = [],
): Partial<Record<Category, number>> {
  const result: Partial<Record<Category, number>> = {}
  let rng = 1
  for (let i = 0; i < DRAWS; i++) {
    const d = drawPlace(pool, categories, used, rng)!
    result[d.category] = (result[d.category] ?? 0) + 1 / DRAWS
    rng = d.rng
  }
  return result
}

describe('nextRandom', () => {
  it('is deterministic per seed and stays in [0, 1)', () => {
    let a = 42
    let b = 42
    for (let i = 0; i < 1000; i++) {
      const [va, na] = nextRandom(a)
      const [vb, nb] = nextRandom(b)
      expect(va).toBe(vb)
      expect(va).toBeGreaterThanOrEqual(0)
      expect(va).toBeLessThan(1)
      a = na
      b = nb
    }
  })

  it('differs between seeds', () => {
    expect(nextRandom(1)[0]).not.toBe(nextRandom(2)[0])
  })
})

describe('drawPlace', () => {
  it('returns the same place for the same seed', () => {
    const a = drawPlace(pool, ['country', 'city'], [], 7)
    const b = drawPlace(pool, ['country', 'city'], [], 7)
    expect(a).toEqual(b)
  })

  it('repeats a whole game for the same seed', () => {
    const play = (seed: number) => {
      const used: string[] = []
      let rng = seed
      for (let i = 0; i < 50; i++) {
        const d = drawPlace(pool, ['country', 'city', 'water'], used, rng)!
        used.push(d.placeId)
        rng = d.rng
      }
      return used
    }
    expect(play(7)).toEqual(play(7))
    expect(play(7)).not.toEqual(play(8))
  })

  it('weights the categories by the square root of their size', () => {
    // 1 : 4 : 9 places give weights of 1 : 2 : 3.
    const share = shares(sized({ water: 1, city: 4, country: 9 }), ['country', 'city', 'water'])
    expect(share.water).toBeCloseTo(1 / 6, CLOSE)
    expect(share.city).toBeCloseTo(2 / 6, CLOSE)
    expect(share.country).toBeCloseTo(3 / 6, CLOSE)
  })

  it('weights by the full size of a category, not by its unused places', () => {
    const p = sized({ city: 4, country: 16 })
    const used = p.country!.slice(1)
    const share = shares(p, ['country', 'city'], used)
    expect(share.country).toBeCloseTo(4 / 6, CLOSE)
    expect(share.city).toBeCloseTo(2 / 6, CLOSE)
  })

  it('normalizes the weights among the active categories', () => {
    const share = shares(sized({ water: 1, city: 4, country: 9 }), ['city', 'water'])
    expect(share.country).toBeUndefined()
    expect(share.city).toBeCloseTo(2 / 3, CLOSE)
    expect(share.water).toBeCloseTo(1 / 3, CLOSE)
  })

  it('normalizes the weights among the categories with unused places', () => {
    const p = sized({ water: 1, city: 4, country: 9 })
    const share = shares(p, ['country', 'city', 'water'], p.country)
    expect(share.country).toBeUndefined()
    expect(share.city).toBeCloseTo(2 / 3, CLOSE)
    expect(share.water).toBeCloseTo(1 / 3, CLOSE)
  })

  it('draws the places of a category uniformly', () => {
    const p = sized({ city: 4 })
    const counts: Record<string, number> = {}
    let rng = 1
    for (let i = 0; i < DRAWS; i++) {
      const d = drawPlace(p, ['city'], [], rng)!
      counts[d.placeId] = (counts[d.placeId] ?? 0) + 1
      rng = d.rng
    }
    for (const id of p.city!) expect(counts[id] / DRAWS).toBeCloseTo(1 / 4, CLOSE)
  })

  it('only draws from active categories', () => {
    let rng = 3
    for (let i = 0; i < 200; i++) {
      const d = drawPlace(pool, ['water', 'city'], [], rng)!
      expect(['water', 'city']).toContain(d.category)
      expect(d.placeId).toMatch(/^(water|city)-/)
      rng = d.rng
    }
  })

  it('never repeats a place and skips used-up categories', () => {
    const used: string[] = []
    let rng = 99
    for (let i = 0; i < 103; i++) {
      const d = drawPlace(pool, ['country', 'city', 'water'], used, rng)!
      expect(used).not.toContain(d.placeId)
      used.push(d.placeId)
      rng = d.rng
    }
    expect(new Set(used).size).toBe(103)
    expect(drawPlace(pool, ['country', 'city', 'water'], used, rng)).toBeNull()
  })

  it('returns null for categories without places', () => {
    expect(drawPlace(pool, ['landmark'], [], 1)).toBeNull()
  })
})

describe('poolOf', () => {
  it('groups place IDs by category', () => {
    expect(
      poolOf([
        { id: 'a', category: 'city' },
        { id: 'b', category: 'country' },
        { id: 'c', category: 'city' },
      ]),
    ).toEqual({ city: ['a', 'c'], country: ['b'] })
  })
})
