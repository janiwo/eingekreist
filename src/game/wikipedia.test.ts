import { describe, expect, it } from 'vitest'
import type { PlaceInfo } from './types'
import { wikipediaLink } from './wikipedia'

const info = (wiki: PlaceInfo['wiki']): PlaceInfo => ({ summary: { de: 'Satz.', en: 'Sentence.' }, wiki })

describe('wikipediaLink', () => {
  it('links the article in the UI language', () => {
    const both = info({ de: 'Kölner Dom', en: 'Cologne Cathedral' })
    expect(wikipediaLink(both, 'de')).toEqual({ lang: 'de', url: 'https://de.wikipedia.org/wiki/K%C3%B6lner_Dom' })
    expect(wikipediaLink(both, 'en')).toEqual({ lang: 'en', url: 'https://en.wikipedia.org/wiki/Cologne_Cathedral' })
  })

  it('falls back to English where the UI language has no article', () => {
    expect(wikipediaLink(info({ en: 'Ahu Tongariki' }), 'de')).toEqual({
      lang: 'en',
      url: 'https://en.wikipedia.org/wiki/Ahu_Tongariki',
    })
  })

  it('keeps commas, colons and slashes readable and encodes the rest', () => {
    expect(wikipediaLink(info({ en: "St. Stephen's Cathedral, Vienna" }), 'en').url).toBe(
      "https://en.wikipedia.org/wiki/St._Stephen's_Cathedral,_Vienna",
    )
    expect(wikipediaLink(info({ en: 'Christ the Redeemer (statue)' }), 'en').url).toBe(
      'https://en.wikipedia.org/wiki/Christ_the_Redeemer_(statue)',
    )
    expect(wikipediaLink(info({ en: 'A/B: C & D?' }), 'en').url).toBe('https://en.wikipedia.org/wiki/A/B:_C_%26_D%3F')
  })
})
