/**
 * Checks the landmarks' Wikipedia articles against Wikipedia itself: every title exists, is no
 * redirect and no disambiguation page, is about the sight itself (its coordinates lie near the
 * landmark, by the article or else by its Wikidata item, so an article on a namesake such as a
 * fairy tale fails), and the German article is the
 * one English Wikipedia links to (or, where a landmark has none, English links to no German
 * article). Needs the network; run it after adding or renaming landmarks. Not part of the build.
 *
 *   npm run check:wiki
 *
 * Follows Wikipedia's API etiquette: batched requests, one at a time with a pause, a generic
 * User-Agent.
 */
import { LOCALES, type Locale } from '../../src/i18n/locale.ts'
import type { LngLat } from '../../src/game/types.ts'
import { distanceKm } from '../../src/geo/sphere.ts'
import { placeSources } from './list/index.ts'

const USER_AGENT = 'eingekreist-place-check/1.0 (geography game; place list maintenance)'
const BATCH = 50
const PAUSE_MS = 1000
/** How far an article's coordinates may lie from the landmark's, beyond its buffer. */
const NEAR_KM = 25

interface Page {
  title: string
  missing?: boolean
  pageprops?: { disambiguation?: string; wikibase_item?: string }
  coordinates?: { lat: number; lon: number }[]
  langlinks?: { lang: string; title: string }[]
}

interface QueryResult {
  query: {
    normalized?: { from: string; to: string }[]
    redirects?: { from: string; to: string }[]
    pages: Page[]
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Waits as long as Wikipedia asks (`Retry-After`) when it is busy, a few times at most. */
async function politeFetch(url: string, attempts = 4): Promise<Response> {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
    if (res.ok) return res
    if (res.status !== 429 || i === attempts) throw new Error(`${new URL(url).host}: HTTP ${res.status}`)
    const seconds = Number(res.headers.get('retry-after')) || 30 * i
    console.log(`Rate limited, retrying in ${seconds} s …`)
    await sleep(seconds * 1000)
  }
}

/** The pages for the titles, by title as given; with the German language link for English. */
async function pages(lang: Locale, titles: string[]): Promise<Map<string, { page?: Page; redirect?: string }>> {
  const result = new Map<string, { page?: Page; redirect?: string }>()
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH)
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: lang === 'en' ? 'pageprops|coordinates|langlinks' : 'pageprops|coordinates',
      ppprop: 'disambiguation|wikibase_item',
      colimit: 'max',
      titles: batch.join('|'),
      ...(lang === 'en' && { lllang: 'de', lllimit: 'max' }),
    })
    const res = await politeFetch(`https://${lang}.wikipedia.org/w/api.php?${params}`)
    const { query } = (await res.json()) as QueryResult
    const normalized = new Map(query.normalized?.map((n) => [n.from, n.to]))
    const redirects = new Map(query.redirects?.map((r) => [r.from, r.to]))
    const byTitle = new Map(query.pages.map((p) => [p.title, p]))
    for (const title of batch) {
      const name = normalized.get(title) ?? title
      const target = redirects.get(name)
      result.set(title, { page: byTitle.get(target ?? name), redirect: target })
    }
    await sleep(PAUSE_MS)
  }
  return result
}

interface Claim {
  mainsnak: { datavalue?: { value: { latitude: number; longitude: number } } }
}

/** The coordinates (P625) of Wikidata items, by item id; for articles that have none themselves. */
async function wikidataCoordinates(ids: string[]): Promise<Map<string, LngLat[]>> {
  const result = new Map<string, LngLat[]>()
  for (let i = 0; i < ids.length; i += BATCH) {
    const params = new URLSearchParams({
      action: 'wbgetentities',
      format: 'json',
      props: 'claims',
      ids: ids.slice(i, i + BATCH).join('|'),
    })
    const res = await politeFetch(`https://www.wikidata.org/w/api.php?${params}`)
    const { entities } = (await res.json()) as { entities: Record<string, { claims?: Record<string, Claim[]> }> }
    for (const [id, entity] of Object.entries(entities)) {
      const values = (entity.claims?.P625 ?? []).flatMap((c) => c.mainsnak.datavalue?.value ?? [])
      result.set(id, values.map((v) => [v.longitude, v.latitude]))
    }
    await sleep(PAUSE_MS)
  }
  return result
}

/** Where the article says its subject is: its own coordinates, else its Wikidata item's. */
function coordinatesOf(page: Page, wikidata: Map<string, LngLat[]>): LngLat[] {
  if (page.coordinates?.length) return page.coordinates.map((c) => [c.lon, c.lat])
  const item = page.pageprops?.wikibase_item
  return (item && wikidata.get(item)) || []
}

const landmarks = placeSources.filter((p) => p.category === 'landmark' && p.info)

/** The landmark's point and how far from it the article's coordinates may lie. */
function near(p: (typeof landmarks)[number]): { at: LngLat; km: number } | undefined {
  return p.source.kind === 'point' ? { at: p.source.at, km: p.source.bufferKm + NEAR_KM } : undefined
}
const problems: string[] = []

// English first: its language links name the German articles to compare with.
const en = await pages('en', landmarks.map((p) => p.info!.wiki.en))
const linkedDe = (p: (typeof landmarks)[number]) =>
  en.get(p.info!.wiki.en)?.page?.langlinks?.find((l) => l.lang === 'de')?.title
const found = new Map<Locale, Awaited<ReturnType<typeof pages>>>([['en', en]])
for (const lang of LOCALES.filter((l) => l !== 'en')) {
  const titles = landmarks.flatMap((p) => [p.info!.wiki[lang], lang === 'de' ? linkedDe(p) : undefined])
  found.set(lang, await pages(lang, [...new Set(titles.filter((t) => t !== undefined))]))
}
const uncoordinated = [...found.values()].flatMap((byTitle) =>
  [...byTitle.values()].flatMap(({ page }) => (page && !page.coordinates?.length && page.pageprops?.wikibase_item) || []),
)
const wikidata = await wikidataCoordinates([...new Set(uncoordinated)])

for (const lang of LOCALES) {
  for (const p of landmarks) {
    const title = p.info!.wiki[lang]
    if (title === undefined) continue
    const { page, redirect } = found.get(lang)!.get(title)!
    if (!page || page.missing) problems.push(`${p.id}: ${lang} article "${title}" does not exist`)
    else if (redirect) problems.push(`${p.id}: ${lang} article "${title}" redirects to "${redirect}"`)
    else if (page.pageprops?.disambiguation !== undefined) problems.push(`${p.id}: ${lang} "${title}" is a disambiguation page`)
    else {
      // About the sight itself: the article has coordinates near the landmark.
      const target = near(p)
      if (!target) continue
      const coords = coordinatesOf(page, wikidata)
      if (coords.length === 0) problems.push(`${p.id}: ${lang} article "${title}" has no coordinates, is it about the sight?`)
      else {
        const km = Math.min(...coords.map((c) => distanceKm(target.at, c)))
        if (km > target.km) problems.push(`${p.id}: ${lang} article "${title}" lies ${Math.round(km)} km from the landmark`)
      }
    }
  }
}

// The German article is the one English Wikipedia links to (that link may be a redirect).
for (const p of landmarks) {
  const linked = linkedDe(p)
  const target = linked && (found.get('de')!.get(linked)?.redirect ?? linked)
  const de = p.info!.wiki.de
  if (target !== de) {
    problems.push(`${p.id}: German article is ${de ? `"${de}"` : 'none'}, English Wikipedia links to ${linked ? `"${linked}"` : 'none'}`)
  }
}

console.log(`${landmarks.length} landmarks checked`)
if (problems.length > 0) {
  console.log(`✗ ${problems.length} problems:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log('✓ all articles found')
