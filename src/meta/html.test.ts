import { describe, expect, it } from 'vitest'
import { de } from '../i18n/de'
import { en } from '../i18n/en'
import { DESCRIPTION_MAX_LENGTH, escapeHtml, headTags, noscriptNote, renderIndexHtml, SITE_URL } from './html'

const INDEX = '<html><head><title>Eingekreist</title></head><body><div id="root"></div></body></html>'

describe('page meta texts', () => {
  it.each([
    ['en', en],
    ['de', de],
  ])('%s description fits in a search result', (_, strings) => {
    expect(strings.meta.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH)
  })
})

describe('escapeHtml', () => {
  it('escapes markup and quotes', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;')
  })
})

describe('headTags', () => {
  const tags = headTags()

  it('has the English title and description', () => {
    expect(tags).toContain(`<title>${escapeHtml(en.meta.title)}</title>`)
    expect(tags).toContain(`<meta name="description" content="${escapeHtml(en.meta.description)}" />`)
  })

  it('points link previews at absolute URLs', () => {
    expect(tags).toContain(`<meta property="og:url" content="${SITE_URL}" />`)
    expect(tags).toMatch(/<meta property="og:image" content="https:\/\/[^"]+\.jpg" \/>/)
  })

  it('has valid structured data', () => {
    const json = tags.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1]
    expect(JSON.parse(json!)).toMatchObject({ '@type': 'WebApplication', name: 'Eingekreist', url: SITE_URL })
  })
})

describe('noscriptNote', () => {
  it('shows only without JavaScript, in English and German', () => {
    const note = noscriptNote()
    expect(note).toMatch(/^<noscript>.*<\/noscript>$/)
    expect(note).toContain(escapeHtml(en.meta.noscript))
    expect(note).toContain(`<span lang="de">${escapeHtml(de.meta.noscript)}</span>`)
  })
})

describe('renderIndexHtml', () => {
  it('replaces the title and puts nothing visible into #root', () => {
    const html = renderIndexHtml(INDEX)
    expect(html).not.toContain('<title>Eingekreist</title>')
    expect(html).toContain(`<title>${escapeHtml(en.meta.title)}</title>`)
    expect(html).toContain(`<div id="root">${noscriptNote()}</div>`)
  })

  it('fails loudly when index.html changed shape', () => {
    expect(() => renderIndexHtml(INDEX.replace('<div id="root"></div>', '<div id="app"></div>'))).toThrow(/root/)
    expect(() => renderIndexHtml(INDEX.replace('<title>Eingekreist</title>', ''))).toThrow(/title/)
  })
})
