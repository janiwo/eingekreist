import { expect, test } from '@playwright/test'
import { openGlobe } from './helpers'

test('search engines and link previews get the description, the app replaces it', async ({ page, request }) => {
  // What a crawler gets without running JavaScript.
  const response = await request.get('/')
  const html = await response.text()
  expect(html).toContain('<html lang="en">')
  expect(html).toMatch(/<meta name="description" content="[^"]{50,}" \/>/)
  expect(html).toContain('<meta property="og:image" content="https://janiwo.github.io/eingekreist/og-image.jpg" />')
  expect(html).toContain('<main class="about"><h1>Eingekreist</h1>')
  expect(html).toContain('<section lang="de">')

  const image = await request.get('/og-image.jpg')
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toContain('image/jpeg')

  // Once the app runs, the plain text is gone and the start screen shows.
  const globe = await openGlobe(page)
  await expect(page.locator('main.about')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Spiel starten' })).toBeVisible()
  globe.expectNoErrors()
})
