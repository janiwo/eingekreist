# Eingekreist – working agreement for coding agents

Hotseat geography game: players draw circles on a 3D globe, the smallest circle touching the target place scores. Product spec: [SPEC.md](SPEC.md). Work plan: GitHub issues of type **Feature** (https://github.com/janiwo/eingekreist/issues?q=is%3Aissue%20type%3AFeature).

## Language

- **Everything is in English**: docs, code, comments, test names, commit messages, branch names, PR titles and descriptions.
- **Only exception: the app's UI text, in German and English.** It lives exclusively in `src/i18n/de.ts` and `src/i18n/en.ts` (same keys, typed as `Strings`), never inline. Components read it through `useI18n()`. Text that is the same in every language by design is the exception: default player names („Player 1“, `src/game/state.ts`) and each language's own name in the switch (`src/i18n/locale.ts`). Place names come with every language from the place data; English names live in `scripts/places/list/en.ts`.

## How we work

- **Features are GitHub issues** of type Feature (label `enhancement`). There is no milestones file. A feature issue holds the agreed scope and a "Done when" list; new features are created there, not in a file.
- **One feature at a time, one PR per feature.** Only start a feature when the user asks. When it's done, open the PR with `Closes #<issue>` and stop. Don't start the next one on your own.
- **SPEC.md is binding.** If the spec doesn't cover something, choose a sensible default and note it in the PR description under "Decisions". Don't stop to ask.
- **Ask only real product decisions**: game rules, content, look and feel, anything public or costly. Collect questions and ask them together. While waiting, keep working on whatever doesn't depend on the answer.
- **No hosting or deployment** until the user explicitly approves it.
- **Place list**: build and maintain it yourself. No review by the user is needed. Don't propose places listed in [DECLINED_PLACES.md](DECLINED_PLACES.md), and add every place that is left out there, with its reason.
- If the spec changes during a feature, update SPEC.md in the same PR.
- **Claude Code**: run features through the `/milestone` skill (`.claude/skills/milestone/`). A PostToolUse hook (`.claude/hooks/check-ts.sh`) typechecks and lints after every TS edit. Project permissions live in `.claude/settings.json`, which forbids `gh pr merge` and force-pushes.

## Git

- Branch per feature: `<issue>-<short-name>` (e.g. `50-online-multiplayer`), cut from an up-to-date `main`. If it builds on a feature whose PR is not merged yet, branch from that branch and set it as the PR base (stacked PR). Say so in the PR description.
- Small commits with clear messages. Push regularly.
- PR via `gh pr create`. Title: the issue's title. Body sections:
  - What: what was built
  - Decisions: defaults chosen where the spec was silent
  - How to test: `npm run dev`, plus what to click
  - Screenshots: describe them. They aren't committed.
  - Open points: anything left open
  - `Closes #<issue>` at the end
- Never force-push `main`, never merge your own PRs.

## Definition of done (every feature)

All of the following must pass before the PR is opened:

```sh
npm test          # Vitest unit tests
npm run e2e       # Playwright: the browser tests the branch's changes need
npm run lint
npm run build
```

- **`npm run e2e` picks the tests itself**, from the files changed since `origin/main` (rules in `scripts/e2eScope.ts`): none for docs and scripts, one whole game for new places, the matching files for a feature, everything for shared code. Run it once, as the last step before the PR, and again only if app code changed after it. Don't run `npm run e2e -- --all` on top.
- While working, run just the file you are changing: `npm run e2e -- e2e/online.e2e.ts --project=desktop`. Don't run heavy work beside it: the globe renders in software, and load makes tests time out.
- **Keep the suite small.** An e2e test is for what only a browser shows: the globe, touch, focus, layout, reloads, two devices. Rules, data and texts belong in unit tests. Extend an existing flow before adding a test. Tests run on desktop only; tag `@mobile` where touch or the narrow layout matters. A new source file that isn't shared gets a rule in `scripts/e2eScope.ts`.
- `npm run e2e` runs one suite at a time per machine (`scripts/e2e.ts`); a second run, also from another checkout, waits. Playwright retries a failed test once: a test that passes on retry is reported as flaky, which is load, not a bug. Only a test that fails twice needs fixing.

- **Look at the result.** Run `npm run screenshot` (start screen; `-- --game / name` for the game screen, `-- --handover / name` for the handover screen, plus `lng,lat,zoom` for a camera view) and inspect the PNGs in `screenshots/`, for both desktop and mobile. After geometry changes, also check polar and antimeridian views.
- The issue's "Done when" list is met. New logic gets unit tests. New user flows are covered by an e2e test, new or extended.
- No console errors in the browser (the e2e helper `openGlobe` checks this).

## Conventions

- **Geometry**: GeoJSON `[lng, lat]` throughout. Distances in km on the sphere. Hit test lives in `src/geo/hitTest.ts`.
- **MapLibre**: import from `src/map/maplibre.ts`, never from `maplibre-gl` directly, because of the worker setup. In dev, the map is exposed as `window.__eingekreist.map` for tests.
- **Online rooms**: the rules live in `src/online/room.ts` as a pure state machine with unit tests; the Durable Object (`worker/room.ts`) only feeds it messages and the clock, stores the state and sends each member `roomView()`. Never put a secret (tokens, other players' circles before the reveal) into a view. Messages from devices are untrusted: parse them with `parseClientMessage`.
- **Generated data**: don't edit it by hand. Change the script that generates it and re-run that.
  - `src/data/basemap/`: `npm run fetch:basemap`
  - place data (`src/data/places.json`): `npm run build:places`
  - app icons in `public/` (favicon, apple-touch-icon, manifest icons): `npm run build:icons`
  - share image `public/og-image.jpg` (link previews): `npm run build:og`. Re-run it after changing the tagline, the icon or the map style.
- **External data sources**: Natural Earth (public domain) and OpenStreetMap (ODbL, attribution required in the UI). Respect the usage policies (rate limits, generic User-Agent without personal data).
- **Randomness**: game logic must accept an injectable RNG/seed, so tests are deterministic.
- **Dependencies**: keep them few. Prefer individual `@turf/*` packages over the full `@turf/turf`.

## Gotchas

- `maplibre-gl.css` sets `position: relative` on the map container. Size the container explicitly.
- `world-atlas`/TopoJSON data causes artifacts on the MapLibre globe. Use planar Natural Earth GeoJSON instead.
- Headless Chromium needs SwiftShader flags for WebGL (`webglArgs` in `playwright.config.ts`).
