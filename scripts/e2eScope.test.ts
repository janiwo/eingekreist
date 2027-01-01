import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { selectTests } from './e2eScope'

const SMOKE = ['--grep', '@smoke', '--project=desktop']

describe('selectTests', () => {
  it('needs no browser for docs, scripts and unit tests', () => {
    expect(selectTests(['SPEC.md', 'scripts/places/list/cities.ts', 'src/game/state.test.ts']).args).toBeNull()
    expect(selectTests([]).args).toBeNull()
  })

  it('plays one game when places are added', () => {
    expect(selectTests(['scripts/places/list/en.ts', 'src/data/places.json', 'DECLINED_PLACES.md']).args).toEqual(SMOKE)
  })

  it('runs the suites of the changed features', () => {
    expect(selectTests(['worker/room.ts', 'src/data/places.json']).args).toEqual(['e2e/online.e2e.ts'])
    expect(selectTests(['src/ui/HowToPlay.tsx', 'e2e/turn.e2e.ts']).args).toEqual([
      'e2e/gameMenu.e2e.ts',
      'e2e/howToPlay.e2e.ts',
      'e2e/turn.e2e.ts',
    ])
  })

  it('runs everything for shared and unknown files', () => {
    for (const file of ['src/App.tsx', 'src/index.css', 'src/i18n/de.ts', 'e2e/helpers.ts', 'package-lock.json', 'src/new.ts']) {
      expect(selectTests(['README.md', file])).toEqual({ args: [], reason: `all tests, because of ${file}` })
    }
  })

  it('only names test files that exist', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).map((f) => `src/${f}`)
    for (const suite of files.flatMap((f) => selectTests([f]).args ?? []).filter((a) => a.startsWith('e2e/'))) {
      expect(existsSync(suite), suite).toBe(true)
    }
  })
})
