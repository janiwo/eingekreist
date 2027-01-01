import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { decodePlaces, type PlaceFile } from '../src/data/placeCodec'
import { drawPlace, poolOf } from '../src/game/draw'
import { STORAGE_KEY } from '../src/game/persistence'
import { CATEGORIES, type Category, type Circle } from '../src/game/types'
import { polygonsOf } from '../src/geo/polygons'
import { de } from '../src/i18n/de'

export const nameInput = (page: Page, n: number) => page.getByLabel(`Name von Spieler ${n}`)
/** The radius readout. */
export const readout = (page: Page) => page.getByRole('status')

/** Parses the readout („Radius: 1.230 km“) into km (1230). */
export async function radiusKm(page: Page): Promise<number> {
  const text = (await readout(page).textContent()) ?? ''
  const match = text.match(/([\d.,]+)\s*km/)
  if (!match) throw new Error(`no radius in "${text}"`)
  return Number(match[1].replace(/\./g, '').replace(',', '.'))
}

/** The persisted game state, as the app stored it. */
export const stored = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.state, STORAGE_KEY)

/** Taps (mobile) or clicks (desktop) the middle of the viewport and waits for the circle. */
export async function tapGlobeCenter(page: Page, isMobile: boolean) {
  const { width, height } = page.viewportSize()!
  if (isMobile) await page.touchscreen.tap(width / 2, height / 2)
  else await page.mouse.click(width / 2, height / 2)
  await expect(readout(page)).toContainText('Radius:')
}

/** Loads the app (at `path`) and waits until the globe has finished rendering. */
export async function openGlobe(page: Page, path = '/') {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  await page.goto(path)
  await page.waitForFunction(() => window.__eingekreist?.map.loaded(), null, { timeout: 30_000 })
  return {
    expectNoErrors: () => expect(errors, errors.join('\n')).toEqual([]),
  }
}

/** Starts a game from the setup screen with its current players and settings, and the first turn. */
export async function startGame(page: Page) {
  await page.getByRole('button', { name: 'Spiel starten' }).click()
  await startTurn(page)
}

/** Taps the handover screen and waits for the turn (with the prompt) to be ready. */
export async function startTurn(page: Page, playerName?: string) {
  const handover = page.getByTestId('handover')
  if (playerName) await expect(handover).toContainText(playerName)
  await handover.click()
  await expect(page.locator('[data-testid="prompt"][data-ready="true"]')).toBeVisible()
}

export const places = decodePlaces(JSON.parse(readFileSync('src/data/places.json', 'utf8')) as PlaceFile)

/**
 * Starts a game without a timer whose first place is `placeId`: with only its category active and a
 * seed that draws it, whatever else is in the dataset.
 */
export async function startGameAt(page: Page, placeId: string) {
  const { category } = places.find((p) => p.id === placeId)!
  const pool = poolOf(places)
  let seed = 1
  while (drawPlace(pool, [category], [], seed)?.placeId !== placeId) seed++
  await keepCategories(page, category)
  await page.evaluate((s) => window.__eingekreist!.startGame!(s, { turnSeconds: null }), seed)
}

/** Stands for a circle that hits the current round's place (see `hitCircle`). */
export const HIT = 'hit'

/**
 * A 100 km circle on the first point of the current place's outline: it hits the place
 * (a unit test in hitTest.test.ts checks this for every place).
 */
export async function hitCircle(page: Page): Promise<Circle> {
  return hitCircleFor((await stored(page)).round.placeId)
}

/** A 100 km circle on the first point of the place's outline: it hits the place. */
export function hitCircleFor(placeId: string): Circle {
  const place = places.find((p) => p.id === placeId)
  if (!place) throw new Error(`unknown place ${placeId}`)
  const [[[[lng, lat]]]] = polygonsOf(place.geometry)
  return { center: [lng, lat], radiusKm: 100 }
}

/** A 1 km circle in the far South Pacific: misses every place. */
export const MISS: Circle = { center: [-150, -60], radiusKm: 1 }

/**
 * Sets up the players by name (adding players as needed), optionally the target score and
 * no timer, and starts the game.
 */
export async function setUpGame(page: Page, names: string[], options: { targetScore?: number; noTimer?: boolean } = {}) {
  for (const [i, name] of names.entries()) {
    if (i >= 2) await page.getByRole('button', { name: 'Spieler hinzufügen' }).click()
    await nameInput(page, i + 1).fill(name)
  }
  if (options.noTimer) await page.getByLabel('Zeit pro Zug').selectOption({ label: 'Ohne Zeitlimit' })
  const score = page.getByTestId('target-score')
  while (options.targetScore !== undefined && Number(await score.textContent()) > options.targetScore) {
    await page.getByRole('button', { name: 'Weniger' }).click()
  }
  await page.getByRole('button', { name: 'Spiel starten' }).click()
}

/** Plays one turn: submits `circle` (through the dev hook), or a hit for `HIT`. */
export async function playTurn(page: Page, name: string, circle: Circle | typeof HIT) {
  await startTurn(page, name)
  const c = circle === HIT ? await hitCircle(page) : circle
  await page.evaluate((c) => window.__eingekreist!.setCircle!(c), c)
  await page.getByRole('button', { name: 'Abgeben' }).click()
}

/** Opens the game bar's menu (how to play, language, new game or leave room). */
export async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menü' }).click()
  await expect(page.getByRole('dialog', { name: 'Menü' })).toBeVisible()
}

/** Switches every other category off on the start screen (German UI). */
export async function keepCategories(page: Page, ...keep: Category[]) {
  for (const c of CATEGORIES.filter((c) => !keep.includes(c))) {
    await page.getByRole('button', { name: de.categories[c].plural }).click()
  }
}
