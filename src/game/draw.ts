import { nextInt, nextRandom, type RngState } from './rng'
import type { Category, Place } from './types'

/** Place IDs per category: everything the drawing needs to know about the dataset. */
export type PlacePool = Partial<Record<Category, readonly string[]>>

export function poolOf(places: readonly Pick<Place, 'id' | 'category'>[]): PlacePool {
  const pool: Partial<Record<Category, string[]>> = {}
  for (const p of places) (pool[p.category] ??= []).push(p.id)
  return pool
}

export interface Draw {
  placeId: string
  category: Category
  rng: RngState
}

/**
 * Picks one of `items` with a probability proportional to its weight. Expects at least one item
 * and positive weights.
 */
function pickWeighted<T extends { weight: number }>(items: readonly T[], rng: RngState): [item: T, next: RngState] {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  const [r, next] = nextRandom(rng)
  let rest = r * total
  for (const item of items) {
    rest -= item.weight
    if (rest < 0) return [item, next]
  }
  // Only reachable through floating-point rounding.
  return [items[items.length - 1], next]
}

/**
 * Two-stage draw (spec §4.2): first one of the active categories, weighted by the square root of
 * its size, then a place from it uniformly. Places in `used` are never drawn again; categories
 * without unused places are left out of the first stage. The weight counts used places too, so
 * the mix of categories stays stable during a game. Returns `null` when no unused place is left.
 */
export function drawPlace(
  pool: PlacePool,
  categories: readonly Category[],
  used: readonly string[],
  rng: RngState,
): Draw | null {
  const usedSet = new Set(used)
  const candidates = categories
    .map((category) => {
      const all = pool[category] ?? []
      return { category, weight: Math.sqrt(all.length), ids: all.filter((id) => !usedSet.has(id)) }
    })
    .filter((c) => c.ids.length > 0)
  if (candidates.length === 0) return null

  const [{ category, ids }, rng1] = pickWeighted(candidates, rng)
  const [pi, rng2] = nextInt(rng1, ids.length)
  return { placeId: ids[pi], category, rng: rng2 }
}
