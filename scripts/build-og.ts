/**
 * Generates the share image (link previews, og:image) in public/ from a real game: four players
 * circle Denmark, from a risky miss to a safe but big hit, and the smallest hit wins.
 *
 *   npm run build:og
 *
 * Writes public/og-image.jpg (1200 × 630). Its texts come from the i18n files (`meta`), the icon
 * from public/favicon.svg (`npm run build:icons`). Don't edit the image by hand.
 */
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { webglArgs } from '../playwright.config.ts'

const PLACE_ID = 'denmark'
/** One circle per player, in turn order: [lng, lat, radius km]. Ben gambles and misses, David plays safe. */
const CIRCLES = [
  [9.3, 56.3, 120],
  [8.0, 57.6, 40],
  [11.6, 55.6, 60],
  [10.2, 56.0, 330],
] as const
/** Camera on the circles; the image shows its right part, behind the text. */
const VIEW = { center: [10.6, 56.2] as [number, number], zoom: 3.9 }
const SIZE = { width: 1200, height: 630 }
const OUT = 'public/og-image.jpg'

const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
// Through Vite: the app's modules use extensionless imports, which Node can't resolve.
const { loadPlaces } = (await server.ssrLoadModule('/src/data/places.ts')) as typeof import('../src/data/places.ts')
const { poolOf } = (await server.ssrLoadModule('/src/game/draw.ts')) as typeof import('../src/game/draw.ts')
const { createSetup, createGameReducer, defaultPlayerName } = (await server.ssrLoadModule(
  '/src/game/state.ts',
)) as typeof import('../src/game/state.ts')
const { en } = (await server.ssrLoadModule('/src/i18n/en.ts')) as typeof import('../src/i18n/en.ts')

/** The first seed whose first round names the place: the game draws places from a seeded RNG. */
async function seedFor(placeId: string): Promise<number> {
  const pool = poolOf(await loadPlaces())
  const reduce = createGameReducer(defaultPlayerName)
  const setup = createSetup()
  for (let seed = 1; seed < 100_000; seed++) {
    const state = reduce(setup, { type: 'start', pool, seed })
    if (state.phase === 'playing' && state.round.placeId === placeId) return seed
  }
  throw new Error(`no seed starts with ${placeId}`)
}

const browser = await chromium.launch({ args: webglArgs })
try {
  const seed = await seedFor(PLACE_ID)
  const t = en

  // 1. Play the round on the real globe and photograph the map without the UI.
  const game = await (await browser.newContext({ viewport: SIZE, deviceScaleFactor: 2, locale: 'en' })).newPage()
  await game.goto(server.resolvedUrls!.local[0])
  await game.waitForFunction(() => window.__eingekreist?.map.loaded() && window.__eingekreist.startGame, null, {
    timeout: 30_000,
  })
  for (let i = 2; i < CIRCLES.length; i++) await game.getByRole('button', { name: t.setup.addPlayer }).click()
  await game.evaluate((seed) => window.__eingekreist!.startGame!(seed), seed)
  for (const [lng, lat, radiusKm] of CIRCLES) {
    await game.getByTestId('handover').click()
    await game.locator('[data-testid="prompt"][data-ready="true"]').waitFor()
    await game.evaluate((c) => window.__eingekreist!.setCircle!(c), { center: [lng, lat] as [number, number], radiusKm })
    await game.getByRole('button', { name: t.game.submit }).click()
    await game.getByTestId('handover').or(game.getByTestId('reveal')).waitFor()
  }
  await game.waitForFunction(() => !document.querySelector('[data-ready="false"]'), null, { timeout: 30_000 })
  await game.addStyleTag({
    content:
      'body *{visibility:hidden!important} .maplibregl-canvas-container,.maplibregl-canvas-container *{visibility:visible!important}',
  })
  await game.evaluate(
    (view) =>
      new Promise<void>((resolve) => {
        const map = window.__eingekreist!.map
        map.once('idle', () => resolve())
        map.jumpTo(view)
      }),
    VIEW,
  )
  const map = (await game.screenshot()).toString('base64')

  // 2. Lay the texts and the icon over it.
  const icon = readFileSync('public/favicon.svg').toString('base64')
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  const card = await (await browser.newContext({ viewport: SIZE })).newPage()
  await card.setContent(`<!doctype html><style>
    *{margin:0;box-sizing:border-box}
    body{width:${SIZE.width}px;height:${SIZE.height}px;overflow:hidden;position:relative;background:#0b1020;color:#f2efe8;font-family:-apple-system,"Segoe UI",Inter,Helvetica,Arial,sans-serif}
    .map{position:absolute;inset:0 0 0 360px;background:url(data:image/png;base64,${map}) -290px 0/${SIZE.width}px ${SIZE.height}px no-repeat;-webkit-mask-image:linear-gradient(90deg,transparent,#000 30%)}
    .text{position:relative;width:520px;padding:70px 0 0 64px}
    h1{font-size:74px;font-weight:800;letter-spacing:-1px;margin-top:22px}
    .tagline{font-size:38px;line-height:1.2;margin-top:18px;font-weight:600;color:#f2b544}
    .caption{font-size:24px;margin-top:34px;color:#c9cfdd}
  </style>
  <div class="map"></div>
  <div class="text">
    <img src="data:image/svg+xml;base64,${icon}" width="84" alt="">
    <h1>${esc(t.appName)}</h1>
    <p class="tagline">${esc(t.meta.tagline)}</p>
    <p class="caption">${esc(t.meta.imageCaption)}</p>
  </div>`)
  await card.screenshot({ path: OUT, type: 'jpeg', quality: 88 })
  console.log(`${OUT} (seed ${seed})`)
} finally {
  await browser.close()
  await server.close()
}
