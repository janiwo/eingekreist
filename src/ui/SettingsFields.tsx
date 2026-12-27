import { useId, type CSSProperties } from 'react'
import { MAX_TARGET_SCORE, MIN_TARGET_SCORE } from '../game/state'
import { CATEGORIES, type Category, type Settings } from '../game/types'
import { useI18n } from '../i18n/context'
import { CATEGORY_THEME } from './categoryTheme'

const TIMER_OPTIONS = [30, 45, 60, 90, 120] as const

interface SettingsFieldsProps {
  settings: Settings
  onChange: (changes: Partial<Omit<Settings, 'categories'>>) => void
  onToggleCategory: (category: Category) => void
  /** Shows the values without controls (online, for everyone but the host). */
  readOnly?: boolean
}

/** The game's settings (spec §3): on the start screen, and online in the lobby. */
export function SettingsFields({ settings, onChange, onToggleCategory, readOnly = false }: SettingsFieldsProps) {
  const { t } = useI18n()
  const id = useId()
  const timerText = settings.turnSeconds === null ? t.setup.timerOff : t.setup.seconds(settings.turnSeconds)

  if (readOnly) {
    return (
      <>
        <section aria-labelledby={`${id}-settings`}>
          <h2 id={`${id}-settings`}>{t.setup.settings}</h2>
          <dl className="settings-readonly">
            <div className="setting">
              <dt>{t.setup.targetScore}</dt>
              <dd data-testid="target-score">{settings.targetScore}</dd>
            </div>
            <div className="setting">
              <dt>{t.setup.timer}</dt>
              <dd>{timerText}</dd>
            </div>
            <div className="setting">
              <dt>{t.showBorders}</dt>
              <dd>{settings.showBorders ? t.online.on : t.online.off}</dd>
            </div>
          </dl>
        </section>
        <section aria-labelledby={`${id}-categories`}>
          <h2 id={`${id}-categories`}>{t.setup.categories}</h2>
          <ul className="chips chips--readonly">
            {settings.categories.map((c) => (
              <li key={c} className="chip" style={{ '--chip-color': CATEGORY_THEME[c].color } as CSSProperties}>
                <span aria-hidden="true">{CATEGORY_THEME[c].icon}</span> {t.categories[c].plural}
              </li>
            ))}
          </ul>
          <p className="hint">{t.online.hostOnly}</p>
        </section>
      </>
    )
  }

  return (
    <>
      <section aria-labelledby={`${id}-settings`}>
        <h2 id={`${id}-settings`}>{t.setup.settings}</h2>
        <div className="setting">
          <span id={`${id}-target`}>{t.setup.targetScore}</span>
          <div className="stepper" role="group" aria-labelledby={`${id}-target`}>
            <button
              type="button"
              className="icon-button"
              aria-label={t.setup.decrease}
              disabled={settings.targetScore <= MIN_TARGET_SCORE}
              onClick={() => onChange({ targetScore: settings.targetScore - 1 })}
            >
              {t.setup.decreaseSymbol}
            </button>
            <output aria-live="polite" data-testid="target-score">
              {settings.targetScore}
            </output>
            <button
              type="button"
              className="icon-button"
              aria-label={t.setup.increase}
              disabled={settings.targetScore >= MAX_TARGET_SCORE}
              onClick={() => onChange({ targetScore: settings.targetScore + 1 })}
            >
              {t.setup.increaseSymbol}
            </button>
          </div>
        </div>
        <label className="setting">
          <span>{t.setup.timer}</span>
          <select
            className="select"
            value={settings.turnSeconds ?? 'off'}
            onChange={(e) => onChange({ turnSeconds: e.target.value === 'off' ? null : Number(e.target.value) })}
          >
            {TIMER_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {t.setup.seconds(s)}
              </option>
            ))}
            <option value="off">{t.setup.timerOff}</option>
          </select>
        </label>
        <label className="setting">
          <span>{t.showBorders}</span>
          <input
            type="checkbox"
            className="switch"
            checked={settings.showBorders}
            onChange={(e) => onChange({ showBorders: e.target.checked })}
          />
        </label>
      </section>

      <section aria-labelledby={`${id}-categories`}>
        <h2 id={`${id}-categories`}>{t.setup.categories}</h2>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={settings.categories.includes(c)}
              style={{ '--chip-color': CATEGORY_THEME[c].color } as CSSProperties}
              onClick={() => onToggleCategory(c)}
            >
              <span aria-hidden="true">{CATEGORY_THEME[c].icon}</span> {t.categories[c].plural}
            </button>
          ))}
        </div>
        {settings.categories.length === 1 && <p className="hint">{t.setup.atLeastOneCategory}</p>}
      </section>
    </>
  )
}
