import { expect, test } from '@playwright/test'
import { openGlobe, startGame } from './helpers'

test('the country borders setting toggles the border layer', async ({ page }) => {
  await openGlobe(page)
  const visibility = () =>
    page.evaluate(
      () => window.__eingekreist!.map.getLayoutProperty('borders', 'visibility') ?? 'visible',
    )

  expect(await visibility()).toBe('visible')
  await page.getByLabel('Ländergrenzen anzeigen').uncheck()
  expect(await visibility()).toBe('none')
  await startGame(page)
  expect(await visibility()).toBe('none')
})
