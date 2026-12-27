/**
 * What search engines, link previews and browsers without JavaScript see of the page: the head tags
 * and, without JavaScript, a short note inside #root. Nothing visible goes into #root otherwise, so
 * the page doesn't flash text before the start screen. vite.config.ts applies it to index.html; the
 * texts live in the i18n files (`meta`).
 */
import { de } from '../i18n/de'
import { en } from '../i18n/en'

/** Where the production build is served (vite.config.ts `base`). Link previews need absolute URLs. */
export const SITE_URL = 'https://janiwo.github.io/eingekreist/'

/** The share image in public/, made by `npm run build:og`. */
export const OG_IMAGE = { file: 'og-image.jpg', width: 1200, height: 630 }

/** Longer descriptions are cut off in search results. */
export const DESCRIPTION_MAX_LENGTH = 155

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c])

const meta = (attr: 'name' | 'property', key: string, content: string | number) =>
  `<meta ${attr}="${key}" content="${escapeHtml(String(content))}" />`

/** Structured data (schema.org) for search engines. `<` is escaped so the JSON can't end the script. */
function jsonLd(): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: en.appName,
    url: SITE_URL,
    description: en.meta.description,
    image: SITE_URL + OG_IMAGE.file,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript and WebGL',
    inLanguage: ['en', 'de'],
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

/** Title, description, canonical URL, Open Graph and Twitter card tags and structured data, in English. */
export function headTags(): string {
  const image = SITE_URL + OG_IMAGE.file
  return [
    `<title>${escapeHtml(en.meta.title)}</title>`,
    meta('name', 'description', en.meta.description),
    `<link rel="canonical" href="${SITE_URL}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', en.appName),
    meta('property', 'og:title', en.meta.title),
    meta('property', 'og:description', en.meta.description),
    meta('property', 'og:url', SITE_URL),
    meta('property', 'og:locale', 'en_US'),
    meta('property', 'og:locale:alternate', 'de_DE'),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', OG_IMAGE.width),
    meta('property', 'og:image:height', OG_IMAGE.height),
    meta('property', 'og:image:alt', en.meta.imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    jsonLd(),
  ].join('\n    ')
}

/** The note for browsers without JavaScript, in English and German. */
export function noscriptNote(): string {
  return `<noscript><p class="noscript">${escapeHtml(en.meta.noscript)} · <span lang="de">${escapeHtml(de.meta.noscript)}</span></p></noscript>`
}

/** The app's background, which otherwise only comes with the app's CSS, and the noscript note's style. */
const PAGE_CSS = [
  'html{background:#0b1020}',
  '.noscript{margin:40px 16px;text-align:center;color:#f2b544;font:16px/1.5 system-ui,sans-serif}',
].join('')

/**
 * index.html with the head tags in place of its `<title>`, and the noscript note in its empty
 * #root. Throws if either is missing, so a changed index.html can't silently lose them.
 */
export function renderIndexHtml(html: string): string {
  const title = /<title>[^<]*<\/title>/
  const root = '<div id="root"></div>'
  if (!title.test(html)) throw new Error('index.html: no <title> to replace')
  if (!html.includes(root)) throw new Error(`index.html: no empty ${root}`)
  return html
    .replace(title, () => `${headTags()}\n    <style>${PAGE_CSS}</style>`)
    .replace(root, () => `<div id="root">${noscriptNote()}</div>`)
}
