# Eingekreist

**Play it: https://eingekreist.my-apps-playground.workers.dev/**

Geography party game for 2–8 players on one device: whoever hits the named place with the smallest circle scores. Details in [SPEC.md](SPEC.md), planned features as [GitHub issues](https://github.com/janiwo/eingekreist/issues?q=is%3Aissue%20type%3AFeature). The app's UI is German and English; everything else is English.

## Development

```sh
npm install
npm run dev      # dev server, with the room server for online play
npm test         # unit tests (Vitest)
npm run lint     # oxlint
npm run build    # typecheck + production build to dist/
npm run e2e      # browser tests for what the branch changed (Playwright); -- --all runs every one
npm run screenshot                      # → screenshots/desktop.png, mobile.png
npm run screenshot -- / arctic 0,80,2   # camera at lng,lat,zoom
npm run screenshot -- --game / game     # game screen (seed 1), first turn started
npm run screenshot -- --handover / ho   # game screen, handover before the first turn
npm run screenshot -- --online=lobby / lobby  # online: lobby as host (also start, guest, waiting, reveal, end)
npm run build:og                        # rebuild the share image (link previews)
npm run fetch:basemap                   # rebuild the base map from Natural Earth
```

One-time setup for browser tests and screenshots: `npx playwright install chromium`.

Browser tests and screenshots run in headless Chromium with software WebGL (SwiftShader). In the dev server, the MapLibre instance is available to tests as `window.__eingekreist.map`, and online the room as `window.__eingekreist.room`.

Online play needs the room server ([worker/](worker/), a Cloudflare Worker with Durable Objects). The Cloudflare Vite plugin runs it inside `npm run dev` and `vite preview`, so no separate process is needed; its local state lives in `.wrangler/`.

## Deployment

The app and the room server run on Cloudflare Workers ([wrangler.jsonc](wrangler.jsonc)); the address is in [src/meta/site.ts](src/meta/site.ts). Cloudflare's Git integration (Workers Builds) builds and deploys every push to the production branch set in the Cloudflare dashboard (`main`; the online feature branch while it is open): `npm run build`, then `npx wrangler deploy`. `npm run deploy` does the same from a machine logged in with `npx wrangler login`.

[.github/workflows/pages.yml](.github/workflows/pages.yml) runs the checks on every PR; on `main` it publishes the old GitHub Pages address, which only redirects to the app (`npm run build:redirect`). The Node version for CI is pinned in `.node-version`.

## Structure

```
src/
  game/types.ts     data model (place, player, circle, settings)
  game/state.ts     hotseat game: the state machine (reducer)
  online/room.ts    online room: the state machine the room server runs, and each device's view
  online/useRoom.ts a device's WebSocket connection to its room
  geo/hitTest.ts    hit test: geodesic distance from circle center to outline
  map/Globe.tsx     MapLibre globe (land, sea, toggleable country borders)
  map/baseData.ts   base map (land, borders) from src/data/basemap/
  map/maplibre.ts   MapLibre import with explicitly bundled worker
  map/view.ts       start view for each turn
  i18n/de.ts, en.ts German and English UI text
  i18n/context.ts   useI18n(): current language and its strings
  ui/categoryTheme.ts category icons and colors
  data/basemap/     Natural Earth 1:10m as compact GeoJSON
worker/             room server: Worker (creates rooms) and one Durable Object per room
e2e/                Playwright tests (*.e2e.ts)
scripts/            screenshot.ts, fetch-basemap.ts
```

Map data: [Natural Earth](https://www.naturalearthdata.com/), public domain.
