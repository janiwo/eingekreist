/**
 * A cache for slow per-place results (the coast fit), as one JSON file per place. Each entry
 * stores the key it was made with; a different key (anything the result depends on changed)
 * counts as missing.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Polys } from './geometry.ts'

/** SHA-256 of the parts, in order. */
export const hashOf = (parts: (string | Buffer)[]) => parts.reduce((h, p) => h.update(p), createHash('sha256')).digest('hex')

export function fitCache(dir: string) {
  const file = (id: string) => `${dir}/${id}.json`
  return {
    read(id: string, key: string): Polys | undefined {
      if (!existsSync(file(id))) return undefined
      const cached = JSON.parse(readFileSync(file(id), 'utf8')) as { key: string; polys: Polys }
      return cached.key === key ? cached.polys : undefined
    },
    /** Stores the result and returns it. */
    write(id: string, key: string, polys: Polys): Polys {
      mkdirSync(dir, { recursive: true })
      writeFileSync(file(id), JSON.stringify({ key, polys }))
      return polys
    },
  }
}
