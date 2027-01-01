import { useEffect, useRef } from 'react'
import { onlineGameEvent, trackEvent } from '../../analytics/goatcounter'
import { MIN_PLAYERS, type Place } from '../../game/types'
import { useI18n } from '../../i18n/context'
import type { Map as MapLibreMap } from '../../map/maplibre'
import type { Profile } from '../../online/session'
import { useRoom, type RoomEnd } from '../../online/useRoom'
import { EndScreen } from '../EndScreen'
import { Lobby } from './Lobby'
import { OnlineGameScreen } from './OnlineGameScreen'

interface OnlineRoomProps {
  code: string
  profile: Profile
  map: MapLibreMap | null
  placesById: Map<string, Place>
  placesFailed: boolean
  onRetry: () => void
  /** The room's border setting, for the globe. */
  onShowBorders: (show: boolean) => void
  /** Out of the room: left (`null`) or for a reason to show on the start screen. */
  onExit: (reason: RoomEnd | null) => void
}

/** This device in an online room: the lobby, the game, then the final standings. */
export function OnlineRoom({ code, profile, map, placesById, placesFailed, onRetry, onShowBorders, onExit }: OnlineRoomProps) {
  const { t } = useI18n()
  const { view, connected, ended, clockOffset, send, leave: leaveRoom } = useRoom(code, profile)

  useEffect(() => {
    if (ended) onExit(ended)
  }, [ended, onExit])

  const showBorders = view?.settings.showBorders
  useEffect(() => {
    if (showBorders !== undefined) onShowBorders(showBorders)
  }, [showBorders, onShowBorders])

  // Counts starts and ends this device saw happen; the first state (e.g. after a reload) counts nothing.
  const prevPhase = useRef<NonNullable<typeof view>['phase'] | null>(null)
  const phase = view?.phase
  useEffect(() => {
    if (!phase) return
    const event = onlineGameEvent(prevPhase.current, phase)
    prevPhase.current = phase
    if (event) trackEvent(event)
  }, [phase])

  useEffect(() => {
    if (!import.meta.env.DEV || !map || !window.__eingekreist || !view) return
    window.__eingekreist.room = view
  }, [map, view])

  const leave = () => {
    leaveRoom()
    onExit(null)
  }

  const banner = view && !connected && (
    <p className="connection-banner" role="status">
      {t.online.reconnecting}
    </p>
  )

  if (!view) {
    return (
      <main className="screen">
        <div className="card setup lobby">
          <p className="hint" role="status" data-ready="false">
            {t.online.connecting}
          </p>
          <button type="button" className="button button--secondary" onClick={() => onExit(null)}>
            {t.online.backToStart}
          </button>
        </div>
      </main>
    )
  }

  if (view.phase === 'lobby') {
    return (
      <>
        <Lobby view={view} connected={connected} send={send} onLeave={leave} />
        {banner}
      </>
    )
  }

  const game = view.game!
  if (view.phase === 'finished') {
    const isHost = view.you === view.hostId
    const host = view.members.find((m) => m.id === view.hostId)
    return (
      <>
        <EndScreen players={game.players} rounds={game.round.number}>
          {isHost ? (
            <div className="end__actions">
              <button
                type="button"
                className="button button--primary"
                title={t.end.playAgainHint}
                autoFocus
                disabled={view.members.length < MIN_PLAYERS}
                onClick={() => send({ type: 'playAgain' })}
              >
                {t.end.playAgain}
              </button>
              <button type="button" className="button button--secondary" title={t.online.backToLobbyHint} onClick={() => send({ type: 'toLobby' })}>
                {t.online.backToLobby}
              </button>
            </div>
          ) : (
            <p className="hint" role="status">
              {t.online.hostDecides(host?.name ?? '')}
            </p>
          )}
          <button type="button" className="link-button end__leave" onClick={leave}>
            {t.online.leave}
          </button>
        </EndScreen>
        {banner}
      </>
    )
  }

  return (
    <>
      <OnlineGameScreen
        key={game.round.number}
        view={view}
        connected={connected}
        place={placesById.get(game.round.placeId)}
        placesFailed={placesFailed}
        onRetry={onRetry}
        map={map}
        clockOffset={clockOffset}
        send={send}
        onLeave={leave}
      />
      {banner}
    </>
  )
}
