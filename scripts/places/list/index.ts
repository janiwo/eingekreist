import type { Category } from '../../../src/game/types.ts'
import type { Entry, InfoEntry, PlaceSource, Translation } from '../types.ts'
import { cities } from './cities.ts'
import { countries } from './countries.ts'
import { english, englishInfo } from './en.ts'
import { events } from './events.ts'
import { islands } from './islands.ts'
import { landmarks } from './landmarks.ts'
import { landscapes } from './landscapes.ts'
import { waters } from './waters.ts'

const lists: Record<Category, Entry[]> = {
  country: countries,
  city: cities,
  island: islands,
  landscape: landscapes,
  water: waters,
  landmark: landmarks,
  event: events,
}

/** A landmark's or event's info in both languages; German Wikipedia only where it has an article. */
function placeInfo(id: string, de: InfoEntry): PlaceSource['info'] {
  const en = englishInfo[id]
  return {
    summary: { de: de.summary, en: en?.summary ?? '' },
    wiki: { ...(de.wiki !== null && { de: de.wiki }), en: en?.wiki ?? '' },
  }
}

/**
 * The curated place list (spec §4). Edit the per-category files and the English names and
 * landmark and event info in `en.ts`, then `npm run build:places`. Missing English text is left empty,
 * which the validation reports.
 */
export const placeSources: PlaceSource[] = Object.entries(lists).flatMap(([category, entries]) =>
  entries.map(({ name, qualifier, info, ...e }) => {
    const t: Translation | undefined = english[e.id]
    const en: { name?: string; qualifier?: string } = typeof t === 'string' ? { name: t } : (t ?? {})
    return {
      ...e,
      name: { de: name, en: en.name ?? '' },
      ...(qualifier && { qualifier: { de: qualifier, en: en.qualifier ?? '' } }),
      category: category as Category,
      ...(info && { info: placeInfo(e.id, info) }),
    }
  }),
)
