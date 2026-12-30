import { expect, test, type Page } from '@playwright/test'
import { nameInput, openGlobe, openMenu, startGame, stored } from './helpers'

const prompt = (page: Page) => page.getByTestId('prompt')

test('creates a game that survives a reload', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)

  // Players: rename both, add a third and give it the first player's color (they swap).
  await nameInput(page, 1).fill('Anna')
  await nameInput(page, 2).fill('Ben')
  await page.getByRole('button', { name: 'Spieler hinzufügen' }).click()
  await nameInput(page, 3).fill('Cem')
  await page.getByRole('button', { name: 'Farbe von Cem ändern' }).click()
  await page.getByRole('radio', { name: 'Rot' }).click()

  // Settings: target score 4, no timer, only waters and landmarks.
  await page.getByRole('button', { name: 'Weniger' }).click()
  await expect(page.getByTestId('target-score')).toHaveText('4')
  await page.getByLabel('Zeit pro Zug').selectOption({ label: 'Ohne Zeitlimit' })
  for (const c of ['Länder', 'Städte', 'Inseln', 'Landschaften', 'Ereignisse']) {
    await page.getByRole('button', { name: c }).click()
  }
  await expect(page.getByRole('button', { name: 'Gewässer' })).toHaveAttribute('aria-pressed', 'true')

  // Duplicate names block the start.
  await nameInput(page, 2).fill('anna')
  await expect(page.getByRole('alert')).toContainText('Die Namen müssen verschieden sein')
  await expect(page.getByRole('button', { name: 'Spiel starten' })).toBeDisabled()
  await nameInput(page, 2).fill('Ben')

  await startGame(page)
  await expect(prompt(page)).toContainText('Runde 1 · Ziel: 4 Punkte')
  await expect(prompt(page)).toContainText(/Gewässer|Sehenswürdigkeit/)
  // Timer disabled: none is shown.
  await expect(page.getByRole('timer')).toHaveCount(0)
  const promptText = await prompt(page).textContent()
  const before = await stored(page)
  expect(before.phase).toBe('playing')
  expect(before.players.map((p: { name: string }) => p.name)).toEqual(['Anna', 'Ben', 'Cem'])
  expect(before.players[2].color).toBe('#e53935')
  expect(before.settings).toMatchObject({ targetScore: 4, turnSeconds: null, categories: ['water', 'landmark'] })

  // Reload: the same game continues.
  await openGlobe(page)
  await expect(prompt(page)).toHaveAttribute('data-ready', 'true')
  await expect(prompt(page)).toHaveText(promptText!)
  expect(await stored(page)).toEqual(before)

  // "New game" (after confirming) returns to the setup with the same players and settings.
  await openMenu(page)
  await page.getByRole('button', { name: 'Neues Spiel' }).click()
  await page.getByRole('button', { name: 'Weiterspielen' }).click()
  await expect(prompt(page)).toBeVisible()
  await openMenu(page)
  await page.getByRole('button', { name: 'Neues Spiel' }).click()
  await page.getByRole('button', { name: 'Neues Spiel starten' }).click()
  await expect(nameInput(page, 1)).toHaveValue('Anna')
  await expect(nameInput(page, 3)).toHaveValue('Cem')
  await expect(page.getByTestId('target-score')).toHaveText('4')
  expect((await stored(page)).phase).toBe('setup')

  expectNoErrors()
})

test('unnamed players play under their row\'s default name', async ({ page }) => {
  const { expectNoErrors } = await openGlobe(page)
  // The default name is only a placeholder: typing doesn't need to clear it first.
  await expect(nameInput(page, 1)).toHaveValue('')
  await expect(nameInput(page, 1)).toHaveAttribute('placeholder', 'Player 1')
  await nameInput(page, 1).pressSequentially('Dora')
  await expect(nameInput(page, 1)).toHaveValue('Dora')
  await expect(nameInput(page, 2)).toHaveAttribute('placeholder', 'Player 2')

  await startGame(page)
  expect((await stored(page)).players.map((p: { name: string }) => p.name)).toEqual(['Dora', 'Player 2'])

  // Back in the setup, the default name is a placeholder again.
  await openMenu(page)
  await page.getByRole('button', { name: 'Neues Spiel' }).click()
  await page.getByRole('button', { name: 'Neues Spiel starten' }).click()
  await expect(nameInput(page, 1)).toHaveValue('Dora')
  await expect(nameInput(page, 2)).toHaveValue('')
  expectNoErrors()
})

test('keeps the setup draft across a reload', async ({ page }) => {
  await openGlobe(page)
  await nameInput(page, 1).fill('Dora')
  await openGlobe(page)
  await expect(nameInput(page, 1)).toHaveValue('Dora')
})
