import { useEffect, useRef, useState } from 'react'
import { withSettings } from '../../game/state'
import { MIN_PLAYERS, type Settings } from '../../game/types'
import { useI18n } from '../../i18n/context'
import type { ClientMessage } from '../../online/protocol'
import type { RoomView } from '../../online/room'
import { roomLink } from '../../online/session'
import { HowToPlay } from '../HowToPlay'
import { LanguageSwitch } from '../LanguageSwitch'
import { SettingsFields } from '../SettingsFields'
import { Swatches } from '../Swatches'
import { QrCode } from './QrCode'

interface LobbyProps {
  view: RoomView
  /** Whether the connection is up; a reconnect brings the room's state as it is. */
  connected: boolean
  send: (msg: ClientMessage) => boolean
  onLeave: () => void
}

/** Before the game: the room code to invite others, who has joined, and the host's settings. */
export function Lobby({ view, connected, send, onLeave }: LobbyProps) {
  const { t } = useI18n()
  const isHost = view.you === view.hostId
  const host = view.members.find((m) => m.id === view.hostId)
  const [pickColor, setPickColor] = useState(false)
  const settings = useHostSettings(view.settings, isHost && connected, send)
  const canStart = view.members.length >= MIN_PLAYERS

  return (
    <main className="screen">
      <div className="card setup lobby" data-testid="lobby">
        <div className="lobby__code">
          <h1 className="lobby__label">{t.online.roomCode}</h1>
          <p className="lobby__value" data-testid="room-code">
            {view.code}
          </p>
          <div className="lobby__invite">
            <ShareButton code={view.code} />
            <QrButton code={view.code} />
          </div>
        </div>

        <section aria-labelledby="lobby-players">
          <h2 id="lobby-players">{t.online.players(view.members.length)}</h2>
          <ol className="lobby-players">
            {view.members.map((m) => {
              const mine = m.id === view.you
              return (
                <li key={m.id} className={`lobby-player${m.connected ? '' : ' lobby-player--offline'}`}>
                  {mine ? (
                    <button
                      type="button"
                      className="color-dot color-dot--small"
                      style={{ background: m.color }}
                      aria-label={t.online.chooseColor}
                      aria-expanded={pickColor}
                      onClick={() => setPickColor(!pickColor)}
                    />
                  ) : (
                    <span className="color-dot color-dot--small" style={{ background: m.color }} aria-hidden="true" />
                  )}
                  <span className="lobby-player__name">
                    <strong>{m.name}</strong>
                    {m.id === view.hostId && <span className="badge badge--host">{t.online.host}</span>}
                    {mine && <span className="badge">{t.online.you}</span>}
                  </span>
                  {!m.connected && <span className="hint">{t.online.offline}</span>}
                  {mine && pickColor && (
                    <Swatches
                      label={t.online.chooseColor}
                      value={m.color}
                      taken={view.members.map((o) => o.color)}
                      onPick={(color) => {
                        send({ type: 'setColor', color })
                        setPickColor(false)
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ol>
        </section>

        <SettingsFields
          settings={settings.shown}
          readOnly={!isHost}
          onChange={settings.change}
          onToggleCategory={(category) => send({ type: 'toggleCategory', category })}
        />

        <div className="setup-footer">
          {isHost ? (
            <>
              {!canStart && <p className="hint">{t.online.needMore}</p>}
              <button
                type="button"
                className="button button--primary button--large"
                disabled={!canStart}
                onClick={() => send({ type: 'start' })}
              >
                {t.setup.start}
              </button>
            </>
          ) : (
            <p className="lobby__waiting" role="status">
              {t.online.waitingForHost(host?.name ?? '')}
            </p>
          )}
        </div>

        <div className="lobby__links">
          <HowToPlay />
          <LanguageSwitch />
          <button type="button" className="link-button" onClick={onLeave}>
            {t.online.leave}
          </button>
        </div>
      </div>
    </main>
  )
}

/** Shares the room link through the system's share sheet, or copies it where there is none. */
function ShareButton({ code }: { code: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])

  const share = async () => {
    const url = roomLink(code)
    if (navigator.share) {
      try {
        await navigator.share({ title: t.appName, text: t.online.shareText(code), url })
      } catch {
        // Dismissed.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch (e) {
      console.warn(e)
    }
  }

  return (
    <button type="button" className="button button--secondary button--small" onClick={share}>
      <ShareIcon /> <span aria-live="polite">{copied ? t.online.copied : t.online.share}</span>
    </button>
  )
}

/** Shows the room link as a QR code, for the others to scan off this screen. */
function QrButton({ code }: { code: string }) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className="button button--secondary button--small" onClick={() => dialogRef.current?.showModal()}>
        <QrIcon /> {t.online.qr}
      </button>
      <dialog ref={dialogRef} className="card dialog qr-dialog" aria-label={t.online.qr}>
        <form method="dialog" className="qr-dialog__body">
          <QrCode text={roomLink(code)} label={t.online.qrLabel(code)} size={220} />
          <p className="lobby__value">{code}</p>
          <p className="hint">{t.online.qrHint}</p>
          <button className="button button--secondary" autoFocus>
            {t.online.close}
          </button>
        </form>
      </dialog>
    </>
  )
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

function ShareIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3v12M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  )
}

function QrIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3z" />
    </svg>
  )
}

type SettingChanges = Partial<Omit<Settings, 'categories'>>

/**
 * The host's settings as shown: the host's own changes count right away, until the room confirms
 * them. Otherwise quick clicks (e.g. „Fewer“ twice) would each start from the last confirmed value
 * and one of them would be lost.
 */
function useHostSettings(confirmed: Settings, isHost: boolean, send: (msg: ClientMessage) => boolean) {
  const [pending, setPending] = useState<SettingChanges>({})
  const [seen, setSeen] = useState({ confirmed, isHost })
  if (seen.confirmed !== confirmed || seen.isHost !== isHost) {
    // A new state from the room: drop what it has confirmed (or everything, if no longer host or
    // offline: whatever was on its way may be lost, and a reconnect brings the room's values).
    setSeen({ confirmed, isHost })
    const open = Object.entries(pending).filter(([key, value]) => isHost && confirmed[key as keyof SettingChanges] !== value)
    setPending(Object.fromEntries(open) as SettingChanges)
  }
  const shown = withSettings(confirmed, pending)
  const change = (changes: SettingChanges) => {
    const next = withSettings(shown, changes)
    const changed = Object.fromEntries(Object.keys(changes).map((key) => [key, next[key as keyof SettingChanges]])) as SettingChanges
    if (send({ type: 'updateSettings', settings: changed })) setPending((p) => ({ ...p, ...changed }))
  }
  return { shown, change }
}
