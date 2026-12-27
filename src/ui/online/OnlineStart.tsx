import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n/context'
import { CODE_LENGTH, normalizeCode } from '../../online/code'
import { API_ROOMS } from '../../online/protocol'
import { MAX_NAME_LENGTH } from '../../game/types'
import type { Profile } from '../../online/session'
import { Swatches } from '../Swatches'

interface OnlineStartProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  /** The code from a shared link, if the app was opened through one. */
  initialCode: string | null
  /** Why the last attempt to be in a room ended, shown above the form. */
  notice: string | null
  /** Enters the room `code` (just created, or to join). */
  onEnter: (code: string) => void
}

/** The start screen's online tab: name and color, then create a room or join one by code. */
export function OnlineStart({ profile, onProfileChange, initialCode, notice, onEnter }: OnlineStartProps) {
  const { t } = useI18n()
  const id = useId()
  const [code, setCode] = useState(initialCode ?? '')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const create = async () => {
    setCreating(true)
    setError(null)
    try {
      const res = await fetch(API_ROOMS, { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const { code: created } = (await res.json()) as { code: string }
      onEnter(created)
    } catch (e) {
      console.warn(e)
      setError(t.online.createFailed)
      setCreating(false)
    }
  }

  const join = (e: FormEvent) => {
    e.preventDefault()
    const normalized = normalizeCode(code)
    if (normalized) onEnter(normalized)
    else setError(t.online.invalidCode(CODE_LENGTH))
  }

  const message = error ?? notice
  return (
    <div className="online-start">
      <p className="hint">{t.online.intro}</p>
      {message && (
        <p className="hint hint--error" role="alert">
          {message}
        </p>
      )}

      <ProfileFields profile={profile} onProfileChange={onProfileChange} />

      <button type="button" className="button button--primary button--large" disabled={creating} onClick={create}>
        {creating ? t.online.creating : t.online.create}
      </button>

      <div className="divider" aria-hidden="true">
        {t.online.or}
      </div>

      <form className="online-start__join" onSubmit={join}>
        <h2>
          <label htmlFor={`${id}-code`}>
            {t.online.joinTitle}
          </label>
        </h2>
        <div className="online-start__join-row">
          <input
            id={`${id}-code`}
            className="text-input code-input"
            value={code}
            placeholder={t.online.codePlaceholder}
            aria-describedby={`${id}-join-hint`}
            maxLength={CODE_LENGTH + 2}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <button type="submit" className="button button--secondary">
            {t.online.join}
          </button>
        </div>
        <p id={`${id}-join-hint`} className="hint">
          {t.online.joinHint}
        </p>
      </form>
    </div>
  )
}

interface ProfileFieldsProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
}

/** The name and color this device joins rooms with. */
export function ProfileFields({ profile, onProfileChange }: ProfileFieldsProps) {
  const { t } = useI18n()
  const id = useId()
  const [pickColor, setPickColor] = useState(false)
  return (
    <section>
      <h2>
        <label htmlFor={`${id}-name-input`}>
          {t.online.yourName}
        </label>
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
          id={`${id}-name-input`}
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
  )
}
