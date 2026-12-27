/**
 * What search engines, link previews and browsers without JavaScript see of the page: the head tags
 * and a plain-text description inside #root, which React replaces as soon as the app starts.
 * vite.config.ts applies it to index.html; the texts live in the i18n files (`meta`).
 */
import { de } from '../i18n/de'
import { en } from '../i18n/en'
import { LANGUAGE_NAMES } from '../i18n/locale'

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

const paragraphs = (texts: readonly string[]) => texts.map((t) => `<p>${escapeHtml(t)}</p>`).join('')

/** The plain-text description: English first, then German, and a note for browsers without JavaScript. */
export function staticAbout(): string {
  const tagline = (t: string | null) => (t ? `<p class="about__tagline">${escapeHtml(t)}</p>` : '')
  return [
    '<main class="about">',
    `<h1>${escapeHtml(en.appName)}</h1>`,
    tagline(en.meta.tagline),
    paragraphs(en.meta.about),
    `<section lang="de"><h2>${escapeHtml(LANGUAGE_NAMES.de.name)}</h2>${tagline(de.meta.tagline)}${paragraphs(de.meta.about)}</section>`,
    `<noscript><p class="about__noscript">${escapeHtml(en.meta.noscript)} · <span lang="de">${escapeHtml(de.meta.noscript)}</span></p></noscript>`,
    '</main>',
  ].join('')
}

/**
 * Styles for the plain-text description, shown until the app starts or without JavaScript, and the
 * app's background, which otherwise only comes with the app's CSS.
 */
const ABOUT_CSS = [
  'html{background:#0b1020}',
  '.about{box-sizing:border-box;width:calc(100% - 32px);max-width:480px;margin:40px auto;padding:28px;border:1px solid #232a40;border-radius:16px;background:#10172b;color:#d5d9e3;font:16px/1.5 system-ui,sans-serif}',
  '.about h1{margin:0 0 4px;text-align:center;color:#f2efe8}',
  '.about h2{margin:22px 0 6px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#9aa3b8}',
  '.about p{margin:0 0 10px}',
  '.about .about__tagline{text-align:center;color:#f2b544;margin-bottom:16px}',
  '.about section{border-top:1px solid #232a40;margin-top:20px;padding-top:4px}',
  '.about .about__noscript{margin-top:16px;color:#f2b544;font-size:14px}',
].join('')

/**
 * index.html with the head tags in place of its `<title>`, and the plain-text description in its
 * empty #root. Throws if either is missing, so a changed index.html can't silently lose them.
 */
export function renderIndexHtml(html: string): string {
  const title = /<title>[^<]*<\/title>/
  const root = '<div id="root"></div>'
  if (!title.test(html)) throw new Error('index.html: no <title> to replace')
  if (!html.includes(root)) throw new Error(`index.html: no empty ${root}`)
  return html
    .replace(title, () => `${headTags()}\n    <style>${ABOUT_CSS}</style>`)
    .replace(root, () => `<div id="root">${staticAbout()}</div>`)
}
