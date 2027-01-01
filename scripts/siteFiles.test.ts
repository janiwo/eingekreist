import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/en'
import { escapeHtml, renderIndexHtml } from '../src/meta/html'

describe('the real index.html', () => {
  const html = renderIndexHtml(readFileSync('index.html', 'utf8'))
  const href = (rel: string) => html.match(new RegExp(`<link rel="${rel}"[^>]* href="/([^"]+)"`))?.[1]
  const isPng = (file: string) => readFileSync(`public/${file}`).subarray(1, 4).toString() === 'PNG'

  it('takes the page meta tags, and links home screen icons that exist', () => {
    expect(html).toContain(`<title>${escapeHtml(en.meta.title)}</title>`)
    expect(isPng(href('apple-touch-icon')!)).toBe(true)
    const manifest = JSON.parse(readFileSync(`public/${href('manifest')}`, 'utf8')) as { icons: { src: string }[] }
    expect(manifest.icons.length).toBeGreaterThan(0)
    for (const { src } of manifest.icons) expect(isPng(src), src).toBe(true)
  })

  it('has the image of the link preview', () => {
    const image = html.match(/property="og:image" content="([^"]+)"/)![1]
    expect(existsSync(`public${new URL(image).pathname}`)).toBe(true)
  })
})
