/**
 * Builds the page the old GitHub Pages address serves since the app moved to Cloudflare: it sends
 * every visitor on to the app (SITE_URL), keeping a shared link's query. Output: redirect/.
 *
 *   node scripts/build-redirect.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { SITE_URL } from '../src/meta/site.ts'

// The redirect is served from GitHub Pages: pointing it there would reload it forever.
if (new URL(SITE_URL).hostname.endsWith('github.io')) {
  console.error(`✗ SITE_URL (${SITE_URL}) is still the GitHub Pages address; set it to the Cloudflare address first.`)
  process.exit(1)
}

const url = JSON.stringify(SITE_URL)
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Eingekreist has moved</title>
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${SITE_URL}" />
    <meta http-equiv="refresh" content="0; url=${SITE_URL}" />
    <script>location.replace(${url} + location.search + location.hash)</script>
  </head>
  <body>
    <p>Eingekreist has moved to <a href="${SITE_URL}">${SITE_URL}</a>.</p>
  </body>
</html>
`
mkdirSync('redirect', { recursive: true })
// 404.html too: GitHub Pages serves it for every other path under the old address.
for (const file of ['index.html', '404.html']) writeFileSync(`redirect/${file}`, html)
console.log(`✓ redirect/ → ${SITE_URL}`)
