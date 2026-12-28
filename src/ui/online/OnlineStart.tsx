import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n/context'
import { CODE_LENGTH, normalizeCode } from '../../online/code'

interface OnlineStartProps {
  /** The code from a shared link, if the app was opened through one. */
  initialCode: string | null
  /** Why the last attempt to be in a room ended, shown above the form. */
  notice: string | null
  /** To the name step, then a new room. */
  onCreate: () => void
  /** To the name step, then the room `code`. */
  onJoin: (code: string) => void
}

/** The start screen's online tab: create a room or join one by code. The name comes next. */
export function OnlineStart({ initialCode, notice, onCreate, onJoin }: OnlineStartProps) {
  const { t } = useI18n()
  const id = useId()
  const [code, setCode] = useState(initialCode ?? '')
  const [error, setError] = useState<string | null>(null)

  const join = (e: FormEvent) => {
    e.preventDefault()
    const normalized = normalizeCode(code)
    if (normalized) onJoin(normalized)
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

      <button type="button" className="button button--primary button--large" onClick={onCreate}>
        {t.online.create}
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
