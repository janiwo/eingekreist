/**
 * Checks the landmarks' and events' Wikipedia articles against Wikipedia itself: every title exists, is no
 * redirect and no disambiguation page, and a landmark's German article is the one English Wikipedia links
 * to (or, where a place has none, English links to no German article). Needs the network; run
 * it after adding or renaming landmarks or events. Not part of the build.
 *
 *   npm run check:wiki
 *
 * Follows Wikipedia's API etiquette: batched requests, one at a time with a pause, a generic
 * User-Agent.
 */
import { LOCALES, type Locale } from '../../src/i18n/locale.ts'
import { placeSources } from './list/index.ts'

const USER_AGENT = 'eingekreist-place-check/1.0 (geography game; place list maintenance)'
const BATCH = 50
const PAUSE_MS = 1000

interface Page {
  title: string
  missing?: boolean
  pageprops?: { disambiguation?: string }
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
      prop: lang === 'en' ? 'pageprops|langlinks' : 'pageprops',
      ppprop: 'disambiguation',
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

const withInfo = placeSources.filter((p) => p.info)
// Only a landmark's German article must be the one English Wikipedia links to: for an event, one
// language often covers it in the article on the person.
const compared = withInfo.filter((p) => p.category === 'landmark')
const problems: string[] = []

// English first: its language links name the German articles to compare with.
const en = await pages('en', withInfo.map((p) => p.info!.wiki.en))
const linkedDe = (p: (typeof withInfo)[number]) =>
  en.get(p.info!.wiki.en)?.page?.langlinks?.find((l) => l.lang === 'de')?.title
const found = new Map<Locale, Awaited<ReturnType<typeof pages>>>([['en', en]])
for (const lang of LOCALES.filter((l) => l !== 'en')) {
  const titles = [...withInfo.map((p) => p.info!.wiki[lang]), ...(lang === 'de' ? compared.map(linkedDe) : [])]
  found.set(lang, await pages(lang, [...new Set(titles.filter((t) => t !== undefined))]))
}

for (const lang of LOCALES) {
  for (const p of withInfo) {
    const title = p.info!.wiki[lang]
    if (title === undefined) continue
    const { page, redirect } = found.get(lang)!.get(title)!
    if (!page || page.missing) problems.push(`${p.id}: ${lang} article "${title}" does not exist`)
    else if (redirect) problems.push(`${p.id}: ${lang} article "${title}" redirects to "${redirect}"`)
    else if (page.pageprops?.disambiguation !== undefined) problems.push(`${p.id}: ${lang} "${title}" is a disambiguation page`)
  }
}

// That link may be a redirect.
for (const p of compared) {
  const linked = linkedDe(p)
  const target = linked && (found.get('de')!.get(linked)?.redirect ?? linked)
  const de = p.info!.wiki.de
  if (target !== de) {
    problems.push(`${p.id}: German article is ${de ? `"${de}"` : 'none'}, English Wikipedia links to ${linked ? `"${linked}"` : 'none'}`)
  }
}

console.log(`${withInfo.length} landmarks and events checked`)
if (problems.length > 0) {
  console.log(`✗ ${problems.length} problems:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log('✓ all articles found')
