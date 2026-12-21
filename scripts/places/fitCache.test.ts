import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { fitCache, hashOf } from './fitCache.ts'
import type { Polys } from './geometry.ts'

const square: Polys = [[[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]]
const dirs: string[] = []
const cache = () => {
  const dir = mkdtempSync(join(tmpdir(), 'fit-cache-'))
  dirs.push(dir)
  return fitCache(join(dir, 'fitted'))
}
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })))

describe('fitCache', () => {
  it('gives back what was stored under the same key, unchanged', () => {
    const c = cache()
    const precise: Polys = [[[[0.123456789012345, -33.000000000000014], [1, 0], [1, 1], [0.123456789012345, -33.000000000000014]]]]
    expect(c.write('lisbon', 'k1', precise)).toBe(precise)
    expect(c.read('lisbon', 'k1')).toEqual(precise)
  })

  it('treats a different key as missing', () => {
    const c = cache()
    c.write('lisbon', 'k1', square)
    expect(c.read('lisbon', 'k2')).toBeUndefined()
  })

  it('treats a place never stored as missing', () => {
    expect(cache().read('porto', 'k1')).toBeUndefined()
  })
})

describe('hashOf', () => {
  it('depends on every part and their order', () => {
    expect(hashOf(['a', 'b'])).toBe(hashOf(['a', 'b']))
    expect(hashOf(['a', 'b'])).not.toBe(hashOf(['b', 'a']))
    expect(hashOf(['a', 'b'])).not.toBe(hashOf(['a', 'c']))
  })
})
