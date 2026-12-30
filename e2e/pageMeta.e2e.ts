import { expect, test } from '@playwright/test'
import { openGlobe } from './helpers'

test('search engines and link previews get the description, the start screen shows', async ({ page, request }) => {
  // What a crawler gets without running JavaScript.
  const response = await request.get('/')
  const html = await response.text()
  expect(html).toContain('<html lang="en">')
  expect(html).toMatch(/<meta name="description" content="[^"]{50,}" \/>/)
  expect(html).toContain('<meta property="og:image" content="https://eingekreist.my-apps-playground.workers.dev/og-image.jpg" />')
  // Nothing visible in #root before the app starts, so no text flashes before the start screen.
  expect(html).toMatch(/<div id="root"><noscript>.*<\/noscript><\/div>/)

  const image = await request.get('/og-image.jpg')
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toContain('image/jpeg')

  const globe = await openGlobe(page)
  await expect(page.getByRole('button', { name: 'Spiel starten' })).toBeVisible()
  globe.expectNoErrors()
})
