import { expect, test, type Page } from '@playwright/test'
import { openGlobe, openMenu, setUpGame, startTurn } from './helpers'

const helpButton = (page: Page) => page.getByRole('button', { name: 'So wird gespielt' })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'So wird gespielt' })

test('opens the instructions from the start screen', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)

  await helpButton(page).click()
  await expect(dialog(page)).toBeVisible()
  await expect(dialog(page)).toContainText('Wer zuerst die Zielpunktzahl erreicht, gewinnt.')
  await expect(dialog(page).getByRole('img', { name: 'Beispiel: Drei Kreise um einen Ort' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toBeHidden()

  // „Verstanden“ closes it too.
  await helpButton(page).click()
  await dialog(page).getByRole('button', { name: 'Verstanden' }).click()
  await expect(dialog(page)).toBeHidden()
  // Closing doesn't submit the setup form around the button.
  await helpButton(page).click()
  await dialog(page).getByRole('button', { name: 'Schließen' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Spiel starten' })).toBeVisible()
  await expect(page.getByTestId('handover')).toHaveCount(0)
  expectNoErrors()
})

test('opens the instructions from the game menu at the handover, but not during a turn', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)
  await setUpGame(page, ['Anna', 'Ben'], { targetScore: 3 })

  await expect(page.getByTestId('handover')).toBeVisible()
  await openMenu(page)
  await helpButton(page).click()
  await expect(dialog(page)).toContainText('Ihr spielt reihum auf einem Gerät.')
  // The menu closed behind it.
  await expect(page.getByRole('dialog', { name: 'Menü' })).toBeHidden()
  // The language lives in the menu now, not in the instructions.
  await expect(dialog(page).getByRole('group', { name: 'Sprache' })).toHaveCount(0)
  await dialog(page).getByRole('button', { name: 'Schließen' }).click()
  await expect(dialog(page)).toBeHidden()

  await startTurn(page, 'Anna')
  await openMenu(page)
  await expect(helpButton(page)).toHaveCount(0)
  expectNoErrors()
})
