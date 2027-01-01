/**
 * Which browser tests a change needs (`npm run e2e`). Every changed file is looked up in RULES, top
 * to bottom; the first match counts. A file without a rule runs everything, so a new file is never
 * silently untested: give it a rule here when its tests are known.
 */

/** Test files in e2e/, without `.e2e.ts`. */
export type Suite = 'circle' | 'game' | 'gameMenu' | 'globe' | 'howToPlay' | 'keyboard' | 'language' | 'online' | 'places' | 'reveal' | 'turn'

/** `none`: unit tests and validation cover it. `smoke`: one whole game on desktop. */
type Scope = 'none' | 'smoke' | 'all' | Suite[]

const RULES: [RegExp, Scope][] = [
  // No effect on the running app
  [/\.md$|^\.(claude|github|vscode)\/|^\.gitignore$|^LICENSE/, 'none'],
  [/\.test\.tsx?$/, 'none'],
  [/^scripts\//, 'none'],
  [/^(public\/|index\.html$|src\/meta\/)/, 'none'],
  // Data: validated at build time and by unit tests, which also hit every place
  [/^src\/data\/(places\.json|basemap\/)/, 'smoke'],
  [/^src\/analytics\//, 'smoke'],
  // Features
  [/^(worker\/|wrangler\.jsonc$|src\/online\/|src\/ui\/online\/)/, ['online']],
  [/^src\/debug\//, ['places']],
  [/^src\/map\/(CircleEditor\.tsx|circleLayer\.ts)$|^src\/geo\/circle\.ts$/, ['circle', 'keyboard', 'turn', 'reveal']],
  [/^src\/(map\/(RevealLayers\.tsx|revealCamera\.ts|placeMarker\.ts)|geo\/placeView\.ts|game\/wikipedia\.ts)$/, ['reveal', 'places']],
  [/^src\/ui\/(Reveal|EndScreen)\.tsx$/, ['reveal', 'turn', 'online']],
  [/^src\/ui\/GameMenu\.tsx$/, ['gameMenu', 'game', 'online']],
  [/^src\/ui\/HowToPlay\.tsx$/, ['howToPlay', 'gameMenu']],
  [/^src\/(ui\/LanguageSwitch\.tsx|i18n\/(locale|context|I18nProvider)\.tsx?)$/, ['language', 'gameMenu']],
  [/^src\/ui\/(SetupScreen|Swatches|SettingsFields)\.tsx$/, ['game', 'globe', 'online', 'language']],
  [/^src\/ui\/TurnTimer\.tsx$/, ['turn']],
  [/^src\/game\/(state|scoring|draw|rng|persistence)\.ts$|^src\/geo\/hitTest\.ts$/, ['game', 'turn', 'reveal', 'online']],
]

const SUITE_FILE = /^e2e\/(\w+)\.e2e\.ts$/

const scopeOf = (file: string): Scope => {
  const suite = file.match(SUITE_FILE)?.[1]
  return suite ? [suite as Suite] : (RULES.find(([pattern]) => pattern.test(file))?.[1] ?? 'all')
}

export interface Selection {
  /** `playwright test` arguments; `null` when no browser test is needed. */
  args: string[] | null
  /** One line for the console. */
  reason: string
}

/** The tests for the changed files (paths from the repository root). */
export function selectTests(changed: readonly string[]): Selection {
  const scopes = changed.map((file) => ({ file, scope: scopeOf(file) }))
  const everything = scopes.find(({ scope }) => scope === 'all')
  if (everything) return { args: [], reason: `all tests, because of ${everything.file}` }
  const suites = [...new Set(scopes.flatMap(({ scope }) => (Array.isArray(scope) ? scope : [])))].sort()
  if (suites.length > 0) return { args: suites.map((s) => `e2e/${s}.e2e.ts`), reason: suites.join(', ') }
  if (scopes.some(({ scope }) => scope === 'smoke')) {
    return { args: ['--grep', '@smoke', '--project=desktop'], reason: 'one whole game: only data changed' }
  }
  return { args: null, reason: 'nothing to test in the browser' }
}
