import { expect, test } from '@playwright/test'
import { openGlobe, openMenu, readout, setUpGame, startTurn, tapGlobeCenter } from './helpers'

test('switches the language from the game menu, even during a turn', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)
  await setUpGame(page, ['Anna', 'Ben'], { targetScore: 3 })
  await startTurn(page, 'Anna')

  // The game bar has one button besides the place.
  await expect(page.getByRole('button', { name: 'Neues Spiel' })).toHaveCount(0)
  await openMenu(page)
  const menu = page.getByRole('dialog', { name: 'Menü' })
  await expect(menu.getByRole('button', { name: 'Neues Spiel' })).toBeVisible()

  await menu.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible()
  // The menu stays open, in the new language.
  const englishMenu = page.getByRole('dialog', { name: 'Menu' })
  await expect(englishMenu.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
  await expect(englishMenu.getByRole('button', { name: 'New game' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(englishMenu).toBeHidden()
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused()
  expectNoErrors()
})

test('asks before a new game from the menu', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)
  await setUpGame(page, ['Anna', 'Ben'], { targetScore: 3 })

  await openMenu(page)
  await page.getByRole('button', { name: 'Neues Spiel' }).click()
  const confirm = page.getByRole('dialog', { name: 'Das laufende Spiel wird beendet.' })
  await expect(confirm).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Menü' })).toBeHidden()

  // Keep playing: back to the game, focus on the menu button.
  await confirm.getByRole('button', { name: 'Weiterspielen' }).click()
  await expect(confirm).toBeHidden()
  await expect(page.getByTestId('handover')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Menü' })).toBeFocused()
  expectNoErrors()
})

test('a tap outside the menu only closes it: the turn doesn\'t start, no circle is placed', async ({ page }, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile'
  const { width, height } = page.viewportSize()!
  const tap = (x: number, y: number) => (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const menu = page.getByRole('dialog', { name: 'Menü' })
  const { expectNoErrors } = await openGlobe(page)
  await setUpGame(page, ['Anna', 'Ben'])

  // At the handover: the tap closes the menu, the handover stays.
  const handover = page.getByTestId('handover')
  const box = (await handover.boundingBox())!
  await openMenu(page)
  await tap(box.x + box.width / 2, box.y + box.height / 2)
  await expect(menu).toBeHidden()
  await expect(handover).toBeVisible()
  await expect(page.getByRole('timer')).toHaveCount(0)

  // During the turn: the tap on the globe closes the menu, no circle.
  await startTurn(page, 'Anna')
  await openMenu(page)
  await tap(width / 2, height / 2)
  await expect(menu).toBeHidden()
  await expect(readout(page)).toContainText('Tippe auf den Globus')
  await expect(page.getByTestId('handle-center')).toHaveCount(0)

  // The next tap acts normally.
  await tapGlobeCenter(page, isMobile)
  expectNoErrors()
})
