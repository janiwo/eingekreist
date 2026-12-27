import { useI18n } from '../../i18n/context'
import type { Profile } from '../../online/session'
import { HowToPlay } from '../HowToPlay'
import { LanguageSwitch } from '../LanguageSwitch'
import { ProfileFields } from './OnlineStart'

interface JoinScreenProps {
  /** The room of the shared link or QR code. */
  code: string
  profile: Profile
  onProfileChange: (profile: Profile) => void
  /** Why the last attempt to join failed (e.g. the name is taken). */
  notice: string | null
  onJoin: () => void
  /** To the start screen instead. */
  onCancel: () => void
}

/**
 * Opened through a shared link or QR code on a device that has no name yet: only the name, the
 * color and „Join“. (A device with a name joins right away.)
 */
export function JoinScreen({ code, profile, onProfileChange, notice, onJoin, onCancel }: JoinScreenProps) {
  const { t } = useI18n()
  return (
    <main className="screen">
      <form
        className="card setup join-screen"
        data-testid="join-screen"
        aria-labelledby="join-title"
        onSubmit={(e) => {
          e.preventDefault()
          onJoin()
        }}
      >
        <div className="setup-head">
          <h1 className="brand">{t.appName}</h1>
          <div className="setup-head__links">
            <HowToPlay />
            <LanguageSwitch />
          </div>
        </div>
        <h2 id="join-title" className="join-screen__title">
          {t.online.joinRoom(code)}
        </h2>
        {notice && (
          <p className="hint hint--error" role="alert">
            {notice}
          </p>
        )}
        <ProfileFields profile={profile} onProfileChange={onProfileChange} />
        <button type="submit" className="button button--primary button--large">
          {t.online.join}
        </button>
        <button type="button" className="link-button" onClick={onCancel}>
          {t.online.backToStart}
        </button>
      </form>
    </main>
  )
}
