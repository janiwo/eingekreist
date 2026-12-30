/**
 * Starts a Vite dev server, opens the app in headless Chromium and saves screenshots.
 *
 *   npm run screenshot                      → screenshots/desktop.png + screenshots/mobile.png
 *   npm run screenshot -- /pfad?x=1 name    → custom path / file name prefix
 *   npm run screenshot -- --game / game      → start a game (seed 1) and its first turn
 *   npm run screenshot -- --handover / handover → start a game, stay on the handover screen
 *   npm run screenshot -- --game / arctic 0,80,2   → set camera to lng,lat,zoom
 *   npm run screenshot -- --game / pole 0,80,2 0,85,1500 → also draw a circle at lng,lat with radius km
 *   npm run screenshot -- --reveal / reveal 2,47,300 → play a round (each player draws a circle at lng,lat,
 *                                                     the radius growing per player) and show the reveal
 *   npm run screenshot -- --reveal --seed=1207 / fiji 178,-17,500 → another seed: another first place
 *   npm run screenshot -- --reveal --focus=2 / focus 2,47,300 → then click the 2nd result row (fly to its circle)
 *   npm run screenshot -- --reveal --collapsed / bar 2,47,300 → then collapse the result card into its bar
 *   npm run screenshot -- --reveal --landmarks / sight 2,47,300 → landmarks only
 *   npm run screenshot -- --reveal --events / event 2,47,300 → events only (also with --info)
 *   npm run screenshot -- --reveal --info / info 2,47,300 → landmarks only (or --events), then unfold the info (ⓘ)
 *   npm run screenshot -- --end / end         → play a game to target score 1 and show the end screen
 *   npm run screenshot -- --help / help      → open the instructions (start screen; with --handover/--reveal: game menu)
 *   npm run screenshot -- --game --menu / menu → open the game bar's menu (with --game, --handover or --reveal)
 *   npm run screenshot -- "/?debug=places&place=france" france → show a place (view fits to it)
 *   npm run screenshot -- --online=start / online → online: the start screen's online tab
 *   npm run screenshot -- --online=lobby / lobby  → the lobby as host (a second device joins as Ben)
 *     --online=name (the name step after „Raum erstellen“), --online=guest (the lobby as Ben), --online=waiting (submitted, Ben still draws),
 *     --online=reveal (ready tapped, waiting for Ben), --online=end (the end screen as host)
 *   npm run screenshot -- --all …           → also landscape phone, tablet and a small phone
 *   npm run screenshot -- --lang=en …       → in English (browser language; default German)
 */
import { chromium, devices, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { createServer } from 'vite'
import { webglArgs } from '../playwright.config.ts'
import { CATEGORIES, type Circle, type LngLat } from '../src/game/types.ts'
import { LOCALES, type Locale } from '../src/i18n/locale.ts'

const args = process.argv.slice(2)
const handover = args.includes('--handover')
const help = args.includes('--help')
const menu = args.includes('--menu')
const allDevices = args.includes('--all')
const end = args.includes('--end')
const reveal = end || args.includes('--reveal')
const game = handover || reveal || args.includes('--game')
const collapsed = args.includes('--collapsed')
if (collapsed && !reveal) throw new Error('--collapsed needs --reveal (it folds the result card)')
const info = args.includes('--info')
if (info && (!reveal || end)) throw new Error('--info needs --reveal (it unfolds the sight info in the reveal)')
const only = args.includes('--events') ? 'event' : info || args.includes('--landmarks') ? 'landmark' : undefined
if (only && !game) throw new Error('--landmarks and --events need a game (--game, --handover or --reveal)')
const focus = Number(args.find((a) => a.startsWith('--focus='))?.slice('--focus='.length) ?? 0)
if (focus && !reveal) throw new Error('--focus needs --reveal (it clicks a result row)')
const lang = (args.find((a) => a.startsWith('--lang='))?.slice('--lang='.length) ?? 'de') as Locale
if (!LOCALES.includes(lang)) throw new Error(`unknown --lang=${lang} (${LOCALES.join(', ')})`)
const ONLINE_SCREENS = ['start', 'name', 'lobby', 'guest', 'waiting', 'reveal', 'end'] as const
const online = args.find((a) => a.startsWith('--online='))?.slice('--online='.length) as (typeof ONLINE_SCREENS)[number] | undefined
if (online && !ONLINE_SCREENS.includes(online)) throw new Error(`unknown --online=${online} (${ONLINE_SCREENS.join(', ')})`)
if (online && (game || help)) throw new Error('--online goes alone (it plays its own game)')
const seed = Number(args.find((a) => a.startsWith('--seed='))?.slice('--seed='.length) ?? 1)
const positional = args.filter((a) => !a.startsWith('--'))
const [path = '/', prefix = ''] = positional
// --reveal takes the circle right after the prefix; it has no camera view (the reveal sets it).
const [view, circle] = reveal ? [undefined, positional[2] ?? '10,20,1000'] : positional.slice(2)
if (circle && !game) throw new Error('drawing a circle needs --game (the circle editor is part of a turn)')
if (circle && handover) throw new Error('--handover shows no circle')
if (menu && (!game || end)) throw new Error('--menu needs --game, --handover or --reveal')
if (help && (end || (game && !handover && !reveal)))
  throw new Error('--help works on the start screen, --handover or --reveal (no help button during a turn or at the end)')
const outDir = 'screenshots'
mkdirSync(outDir, { recursive: true })

const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
// Through Vite: the app's modules use extensionless imports, which Node can't resolve.
const { loadPlaces } = (await server.ssrLoadModule('/src/data/places.ts')) as typeof import('../src/data/places.ts')
const { STORAGE_KEY } = (await server.ssrLoadModule('/src/game/persistence.ts')) as typeof import('../src/game/persistence.ts')
const { polygonsOf } = (await server.ssrLoadModule('/src/geo/polygons.ts')) as typeof import('../src/geo/polygons.ts')
const { STRINGS } = (await server.ssrLoadModule('/src/i18n/context.ts')) as typeof import('../src/i18n/context.ts')
const t = STRINGS[lang]

/** A small circle on the first point of the current place's outline: it hits the place. */
async function hitCircle(page: Page): Promise<Circle> {
  const placeId = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.state.round.placeId, STORAGE_KEY)
  const place = (await loadPlaces()).find((p) => p.id === placeId)
  if (!place) throw new Error(`unknown place ${placeId}`)
  const [[[[lng, lat]]]] = polygonsOf(place.geometry)
  return { center: [lng, lat], radiusKm: 100 }
}
const url = new URL(path, server.resolvedUrls!.local[0]).toString()

/** Opens the app on `page` and waits for the globe. */
async function openApp(page: Page, at = url) {
  await page.goto(at)
  await page.waitForFunction(() => window.__eingekreist?.map.loaded(), null, { timeout: 30_000 })
}

/** Online: `page` creates a room as Anna (or joins as Ben for `guest`); `other` is the second device. */
async function playOnline(page: Page, other: Page, screen: NonNullable<typeof online>) {
  const create = async (p: Page, name: string) => {
    await p.getByRole('tab', { name: t.online.modeOnline }).click()
    if (screen === 'start') return ''
    await p.getByRole('button', { name: t.online.create }).click()
    if (screen === 'name') return ''
    await p.getByLabel(t.online.yourName).fill(name)
    await p.getByRole('button', { name: t.online.next }).click()
    return (await p.getByTestId('room-code').textContent())!
  }
  const joinAs = async (p: Page, code: string, name: string) => {
    await openApp(p, new URL(`/?room=${code}`, url).toString())
    await p.getByLabel(t.online.yourName).fill(name)
    await p.getByRole('button', { name: t.online.next }).click()
    await p.getByTestId('lobby').waitFor()
  }
  if (screen === 'name') {
    await create(page, 'Anna')
    await page.getByTestId('name-screen').waitFor()
    return
  }
  if (screen === 'guest') {
    await openApp(other)
    await joinAs(page, await create(other, 'Anna'), 'Ben')
    return
  }
  const code = await create(page, 'Anna')
  if (screen === 'start') return
  await joinAs(other, code, 'Ben')
  if (screen === 'lobby') return
  if (screen === 'end') {
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: t.setup.decrease }).click()
  }
  await page.getByRole('button', { name: t.setup.start }).click()
  await page.locator('[data-testid="prompt"][data-ready="true"]').waitFor()
  const room = await page.evaluate(() => window.__eingekreist!.room!)
  const place = (await loadPlaces()).find((p) => p.id === room.game!.round.placeId)!
  const [[[[lng, lat]]]] = polygonsOf(place.geometry)
  await page.evaluate((c) => window.__eingekreist!.setCircle!(c), { center: [lng, lat], radiusKm: 100 } satisfies Circle)
  await page.getByRole('button', { name: t.game.submit }).click()
  if (screen === 'waiting') return
  await other.locator('[data-testid="prompt"][data-ready="true"]').waitFor()
  await other.evaluate((c) => window.__eingekreist!.setCircle!(c), { center: [lng + 3, lat + 2], radiusKm: 400 } satisfies Circle)
  await other.getByRole('button', { name: t.game.submit }).click()
  await page.getByTestId('reveal').getByRole('button', { name: t.online.ready }).click()
  if (screen === 'reveal') return
  await other.getByTestId('reveal').getByRole('button', { name: t.online.ready }).click()
  await page.getByTestId('end').waitFor()
}

const browser = await chromium.launch({ args: webglArgs })
try {
  const targets: Record<string, (typeof devices)[string]> = { desktop: devices['Desktop Chrome'], mobile: devices['Pixel 7'] }
  if (allDevices) {
    // Chromium only; WebKit device descriptors still give the viewport, touch and scale.
    Object.assign(targets, {
      landscape: devices['Pixel 7 landscape'],
      tablet: { ...devices['iPad (gen 7)'], defaultBrowserType: 'chromium' },
      small: { ...devices['iPhone SE'], defaultBrowserType: 'chromium' },
    })
  }
  for (const [name, device] of Object.entries(targets)) {
    const context = await browser.newContext({ ...device, locale: lang })
    const page = await context.newPage()
    const logs: string[] = []
    page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`))
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()}: ${m.text()}`))

    // Online: the second device, kept open until the screenshot (closing it would take Ben offline).
    const otherContext = online ? await browser.newContext({ ...devices['Desktop Chrome'], locale: lang }) : null
    if (online) {
      await openApp(page)
      await playOnline(page, await otherContext!.newPage(), online)
    } else await page.goto(url)
    await page
      // startGame is registered by the app right after the map has loaded.
      .waitForFunction(
        (game) => window.__eingekreist?.map.loaded() && (!game || window.__eingekreist.startGame),
        game,
        { timeout: 30_000 },
      )
      .catch(() => logs.push('timeout: globe not loaded'))
    // At --end, target score 1: the first round decides the game.
    const settings = end ? { targetScore: 1 } : undefined
    // One category only: the other categories' chips off.
    if (only) {
      for (const c of CATEGORIES.filter((c) => c !== only)) {
        await page.getByRole('button', { name: t.categories[c].plural }).click()
      }
    }
    if (game) await page.evaluate(({ seed, settings }) => window.__eingekreist!.startGame!(seed, settings), { seed, settings })
    if (reveal) {
      const [lng, lat, radiusKm] = circle!.split(',').map(Number)
      // Every player has a turn; the radius grows by half per player. At --end the first circle
      // sits on the place's outline, so someone surely hits and the game ends.
      await page.getByTestId('handover').waitFor()
      for (let i = 0; await page.getByTestId('handover').isVisible(); i++) {
        await page.getByTestId('handover').click()
        await page.locator('[data-testid="prompt"][data-ready="true"]').waitFor()
        const circle =
          end && i === 0 ? await hitCircle(page) : { center: [lng, lat] as LngLat, radiusKm: radiusKm * (1 + i / 2) }
        await page.evaluate((c) => window.__eingekreist!.setCircle!(c), circle)
        await page.getByRole('button', { name: t.game.submit }).click()
        await page.getByTestId('handover').or(page.getByTestId('reveal')).waitFor()
      }
      if (end) {
        await page.getByTestId('reveal').getByRole('button', { name: t.reveal.toResults }).click()
        await page.getByTestId('end').waitFor()
      }
    } else if (game && !handover) await page.getByTestId('handover').click()
    if (game && (help || menu)) await page.getByRole('button', { name: t.game.menu }).click()
    if (help) {
      await page.getByRole('button', { name: t.howToPlay.title }).click()
      await page.getByRole('dialog').waitFor()
    }
    // Components that settle asynchronously mark themselves data-ready="false" until done.
    await page.evaluate(() => new Promise(requestAnimationFrame))
    await page
      .waitForFunction(() => !document.querySelector('[data-ready="false"]'), null, { timeout: 30_000 })
      .catch(() => logs.push('timeout: [data-ready="false"] still present'))
    if (focus) {
      await page.getByTestId('reveal').locator('tbody tr').nth(focus - 1).click()
      // The flight starts on the click; wait for its end.
      await page.waitForFunction(() => !window.__eingekreist!.map.isMoving())
      await page.evaluate(() => new Promise((resolve) => window.__eingekreist!.map.once('idle', resolve)))
    }
    if (info) await page.getByRole('button', { name: t.reveal.about }).click()
    if (collapsed) {
      await page.getByRole('button', { name: t.reveal.collapse }).click()
      // Past the fold's transition.
      await page.waitForTimeout(400)
    }
    if (view) {
      const [lng, lat, zoom] = view.split(',').map(Number)
      await page.evaluate(
        ({ lng, lat, zoom }) =>
          new Promise<void>((resolve) => {
            const map = window.__eingekreist!.map
            map.once('idle', () => resolve())
            map.jumpTo({ center: [lng, lat], zoom })
          }),
        { lng, lat, zoom },
      )
    }
    if (circle && !reveal) {
      const [lng, lat, radiusKm] = circle.split(',').map(Number)
      await page.evaluate(
        ({ lng, lat, radiusKm }) =>
          new Promise<void>((resolve) => {
            const { map, setCircle } = window.__eingekreist!
            map.once('idle', () => resolve())
            setCircle!({ center: [lng, lat], radiusKm })
          }),
        { lng, lat, radiusKm },
      )
    }
    await page.waitForTimeout(500)
    const canvas = await page.evaluate(() => {
      const c = document.querySelector('canvas.maplibregl-canvas')
      return c ? `${c.clientWidth}×${c.clientHeight}` : 'missing'
    })
    logs.push(`canvas: ${canvas}`)

    const base = `${outDir}/${prefix ? `${prefix}-` : ''}${name}`
    await page.screenshot({ path: `${base}.png` })
    console.log(`✓ ${base}.png`)
    if (help) {
      // The instructions scroll: also capture their end.
      await page.getByRole('dialog').locator('form').evaluate((f) => f.scrollTo(0, f.scrollHeight))
      await page.screenshot({ path: `${base}-end.png` })
      console.log(`✓ ${base}-end.png`)
    }
    for (const l of logs) console.log(`  ${l}`)
    await context.close()
    await otherContext?.close()
  }
} finally {
  await browser.close()
  await server.close()
}
