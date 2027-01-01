import { useId, useState, type FormEvent } from 'react'
import { MAX_NAME_LENGTH } from '../../game/types'
import { useI18n } from '../../i18n/context'
import type { Profile } from '../../online/session'
import { HowToPlay } from '../HowToPlay'
import { LanguageSwitch } from '../LanguageSwitch'
import { Swatches } from '../Swatches'

interface NameScreenProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  /** Why the last attempt failed (e.g. the name is taken in the room). */
  notice: string | null
  /** Creates or joins the room. Resolves once that's under way; rejects with a message to show. */
  onNext: () => Promise<void> | void
  /** To the start screen instead. */
  onCancel: () => void
}

/**
 * The step between the start screen and the room, whether this device creates the room, joins by
 * code or opens a shared link: the name (remembered from last time) and the color, then „Next“.
 */
export function NameScreen({ profile, onProfileChange, notice, onNext, onCancel }: NameScreenProps) {
  const { t } = useI18n()
  const id = useId()
  const [pickColor, setPickColor] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const next = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onNext()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  const message = error ?? notice
  return (
    <main className="screen">
      <form className="card setup name-screen" data-testid="name-screen" onSubmit={next}>
        <div className="setup-head">
          <h1 className="brand">{t.appName}</h1>
          <div className="setup-head__links">
            <HowToPlay />
            <LanguageSwitch />
          </div>
        </div>
        {message && (
          <p className="hint hint--error" role="alert">
            {message}
          </p>
        )}
        <section>
          <h2 className="name-screen__title">
            <label htmlFor={`${id}-name`}>{t.online.yourName}</label>
          </h2>
          <div className="player-row">
            <button
              type="button"
              className="color-dot"
              style={{ background: profile.color }}
              aria-label={t.online.chooseColor}
              aria-expanded={pickColor}
              onClick={() => setPickColor(!pickColor)}
            />
            <input
              id={`${id}-name`}
              className="text-input"
              value={profile.name}
              placeholder={t.online.yourName}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="nickname"
              onChange={(e) => onProfileChange({ ...profile, name: e.target.value })}
            />
            {pickColor && (
              <Swatches
                label={t.online.chooseColor}
                value={profile.color}
                onPick={(color) => {
                  onProfileChange({ ...profile, color })
                  setPickColor(false)
                }}
              />
            )}
          </div>
        </section>
        <button type="submit" className="button button--primary button--large" disabled={busy}>
          {t.online.next}
        </button>
        <button type="button" className="link-button" onClick={onCancel}>
          {t.online.backToStart}
        </button>
      </form>
    </main>
  )
}
