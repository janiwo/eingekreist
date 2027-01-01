import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import type { Circle } from '../src/game/types'
import type { RoomView } from '../src/online/room'
import { hitCircleFor, MISS, openGlobe, readout } from './helpers'

/**
 * Online play: every test runs two devices (browser contexts) against the room server, which the
 * dev server runs locally (the Cloudflare Vite plugin).
 */

/** A second device like the test's own (same viewport, touch, language). */
async function secondDevice(browser: Browser, testInfo: TestInfo): Promise<Page> {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, locale, baseURL } = testInfo.project.use
  const context = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, locale, baseURL })
  return context.newPage()
}

const room = (page: Page) => page.evaluate(() => window.__eingekreist!.room as RoomView)

/** A 100 km circle on the current place's outline: it hits. */
async function hitCircle(page: Page): Promise<Circle> {
  await expect(page.locator('[data-testid="prompt"][data-ready="true"]')).toBeVisible()
  return hitCircleFor((await room(page)).game!.round.placeId)
}

async function submit(page: Page, circle: Circle) {
  await expect(page.locator('[data-testid="prompt"][data-ready="true"]')).toBeVisible()
  await page.evaluate((c) => window.__eingekreist!.setCircle!(c), circle)
  await page.getByRole('button', { name: 'Abgeben' }).click()
}

/** On the name step: enters the name and goes on (into the room). */
async function enterName(page: Page, name: string) {
  await expect(page.getByTestId('name-screen')).toBeVisible()
  await page.getByLabel('Dein Name').fill(name)
  await page.getByRole('button', { name: 'Weiter' }).click()
}

/** Opens the online tab, creates a room and enters the name; returns the room's code. */
async function createRoom(page: Page, name: string): Promise<string> {
  await page.getByRole('tab', { name: 'Online' }).click()
  await page.getByRole('button', { name: 'Raum erstellen' }).click()
  await enterName(page, name)
  await expect(page.getByTestId('lobby')).toBeVisible()
  return (await page.getByTestId('room-code').textContent())!
}

/** Opened through a shared link: enters the name and joins room `code`. */
async function joinByLink(page: Page, code: string, name: string) {
  await enterName(page, name)
  await expect(page.getByTestId('lobby')).toBeVisible()
  await expect(page.getByTestId('room-code')).toHaveText(code)
}

test('plays an online game on two devices: lobby, a simultaneous round, ready check, end', { tag: '@mobile' }, async ({ page, browser }, testInfo) => {
  const host = await openGlobe(page)
  const code = await createRoom(page, 'Anna')
  await expect(page.getByText('Spieler (1/8)')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Spiel starten' })).toBeDisabled()

  const ben = await secondDevice(browser, testInfo)
  const guest = await openGlobe(ben, `/?room=${code}`)
  // A shared link on a device without a name asks for one, and leaves the address.
  await joinByLink(ben, code, 'Ben')
  await expect(ben).toHaveURL(/\/$/)

  await expect(page.getByText('Spieler (2/8)')).toBeVisible()
  await expect(ben.getByText('Warte, bis Anna das Spiel startet …')).toBeVisible()

  // The host's settings reach the guest, who can't change them.
  await page.getByLabel('Zeit pro Zug').selectOption({ label: 'Ohne Zeitlimit' })
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Weniger' }).click()
  await expect(ben.getByTestId('target-score')).toHaveText('1')
  await expect(ben.getByRole('button', { name: 'Weniger' })).toHaveCount(0)
  await expect(ben.getByText('Nur der Host kann die Einstellungen ändern.')).toBeVisible()

  await page.getByRole('button', { name: 'Spiel starten' }).click()

  // Both draw at once. Anna submits first and waits for Ben; she never sees his circle.
  await submit(page, await hitCircle(page))
  await expect(page.getByTestId('waiting')).toContainText('Warte auf Ben')
  await expect(ben.getByRole('button', { name: 'Abgeben' })).toBeVisible()
  await submit(ben, MISS)

  // The reveal on both devices, then the ready check.
  for (const p of [page, ben]) await expect(p.getByTestId('reveal')).toContainText('Anna holt den Punkt')
  // Ben looks elsewhere (`jumpTo` ends the flight to the place); Anna tapping „Ready“ must leave
  // his globe where it is.
  await ben.evaluate(() => window.__eingekreist!.map.jumpTo({ center: [-150, -40], zoom: 3 }))
  await page.getByRole('button', { name: 'Bereit' }).click()
  await expect(page.getByRole('button', { name: 'Warte auf die anderen …' })).toBeDisabled()
  await expect(ben.getByTestId('reveal').getByRole('img', { name: 'bereit' })).toHaveCount(1)
  const benCamera = await ben.evaluate(() => {
    const map = window.__eingekreist!.map
    return { moving: map.isMoving(), center: map.getCenter().toArray(), zoom: map.getZoom() }
  })
  expect(benCamera).toEqual({ moving: false, center: [-150, -40], zoom: 3 })
  await ben.getByRole('button', { name: 'Bereit' }).click()

  for (const p of [page, ben]) await expect(p.getByTestId('end')).toContainText('Anna gewinnt!')
  await expect(ben.getByText('Anna entscheidet, wie es weitergeht.')).toBeVisible()

  // The host takes everyone back to the lobby.
  await page.getByRole('button', { name: 'Neues Spiel' }).click()
  for (const p of [page, ben]) await expect(p.getByTestId('lobby')).toBeVisible()

  host.expectNoErrors()
  guest.expectNoErrors()
})

test('a reload mid-round returns to the same seat, with the placed circle', async ({ page, browser }, testInfo) => {
  await openGlobe(page)
  const code = await createRoom(page, 'Anna')
  const ben = await secondDevice(browser, testInfo)
  await openGlobe(ben, `/?room=${code}`)
  await joinByLink(ben, code, 'Ben')
  await page.getByLabel('Zeit pro Zug').selectOption({ label: 'Ohne Zeitlimit' })
  await page.getByRole('button', { name: 'Spiel starten' }).click()

  await expect(ben.locator('[data-testid="prompt"][data-ready="true"]')).toBeVisible()
  await ben.evaluate((c) => window.__eingekreist!.setCircle!(c), { center: [10, 50], radiusKm: 321 } satisfies Circle)
  // The placed circle stays on the device until submit: the room doesn't know it.
  expect(JSON.stringify(await room(ben))).not.toContain('321')

  await ben.reload()
  await ben.waitForFunction(() => window.__eingekreist?.map.loaded())
  await expect(readout(ben)).toContainText('321 km')
  await expect(page.getByTestId('lobby')).toHaveCount(0)
  expect((await room(ben)).you).toBe('p2')
  await submit(ben, MISS)
  await expect(page.getByRole('button', { name: 'Abgeben' })).toBeVisible()
})

test('leaving while the connection is down reaches the room once it is back', async ({ page, browser }, testInfo) => {
  await openGlobe(page)
  const code = await createRoom(page, 'Anna')
  const ben = await secondDevice(browser, testInfo)
  // Ben's connections go through here: while `down`, each one is closed at once.
  let down = false
  const open = new Set<{ close: () => Promise<void> }>()
  await ben.routeWebSocket(/\/api\/rooms\/.*\/ws$/, (ws) => {
    if (down) return void ws.close()
    ws.connectToServer()
    open.add(ws)
  })
  await openGlobe(ben, `/?room=${code}`)
  await joinByLink(ben, code, 'Ben')
  await expect(page.getByText('Spieler (2/8)')).toBeVisible()

  down = true
  for (const ws of open) await ws.close()
  await expect(ben.getByText('Verbindung unterbrochen')).toBeVisible()
  await ben.getByRole('button', { name: 'Raum verlassen' }).click()
  await expect(ben.getByRole('tab', { name: 'Online' })).toBeVisible()
  // Still in the room, offline, until the leave gets through.
  await expect(page.getByText('Spieler (2/8)')).toBeVisible()

  down = false
  await expect(page.getByText('Spieler (1/8)')).toBeVisible()
})

test('a shared link asks for the name, filled in from last time; a taken name is asked again', async ({ page, browser }, testInfo) => {
  await openGlobe(page)
  const code = await createRoom(page, 'Anna')

  const ben = await secondDevice(browser, testInfo)
  await ben.addInitScript(() => localStorage.setItem('eingekreist.profile', JSON.stringify({ name: 'Ben', color: '#43a047' })))
  await openGlobe(ben, `/?room=${code}`)
  await expect(ben.getByLabel('Dein Name')).toHaveValue('Ben')
  await ben.getByRole('button', { name: 'Weiter' }).click()
  await expect(ben.getByTestId('lobby')).toBeVisible()
  await expect(page.getByText('Spieler (2/8)')).toBeVisible()

  const anna2 = await secondDevice(browser, testInfo)
  await openGlobe(anna2, `/?room=${code}`)
  await enterName(anna2, 'anna')
  await expect(anna2.getByTestId('name-screen').getByRole('alert')).toHaveText('Diesen Namen gibt es im Raum schon. Wähle einen anderen.')
  await joinByLink(anna2, code, 'Cleo')
  await expect(page.getByText('Spieler (3/8)')).toBeVisible()
})

test('says so when the room code is unknown', async ({ page }) => {
  const app = await openGlobe(page)
  await page.getByRole('tab', { name: 'Online' }).click()
  await page.getByLabel('Raum beitreten').fill('XXXX')
  await page.getByRole('button', { name: 'Beitreten' }).click()
  await enterName(page, 'Anna')
  await expect(page.getByRole('alert')).toHaveText('Diesen Raum gibt es nicht (mehr).')
  // An impossible code doesn't even try.
  await page.getByLabel('Raum beitreten').fill('O0')
  await page.getByRole('button', { name: 'Beitreten' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ein Raumcode hat 4 Zeichen.')
  app.expectNoErrors()
})
