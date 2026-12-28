import { expect, test } from '@playwright/test'
import { openGlobe, openMenu, setUpGame, startTurn } from './helpers'

test('switches the language from the game menu, even during a turn', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)
  await setUpGame(page, ['Anna', 'Ben'], { targetScore: 3 })
  await startTurn(page, 'Anna')

  // The game bar has one button besides the place.
  await expect(page.getByRole('button', { name: 'Neues Spiel' })).toHaveCount(0)
  await openMenu(page)
  const menu = page.getByRole('group', { name: 'Menü' })
  await expect(menu.getByRole('button', { name: 'Neues Spiel' })).toBeVisible()

  await menu.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible()
  // The menu stays open, in the new language.
  const englishMenu = page.getByRole('group', { name: 'Menu' })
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
  await expect(page.getByRole('group', { name: 'Menü' })).toBeHidden()

  // Keep playing: back to the game, focus on the menu button.
  await confirm.getByRole('button', { name: 'Weiterspielen' }).click()
  await expect(confirm).toBeHidden()
  await expect(page.getByTestId('handover')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Menü' })).toBeFocused()
  expectNoErrors()
})
