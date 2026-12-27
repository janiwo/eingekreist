import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { gameEvent, trackEvent } from './analytics/goatcounter'
import { usePlaces } from './data/usePlaces'
import { poolOf } from './game/draw'
import { loadGame, saveGame } from './game/persistence'
import { randomSeed } from './game/rng'
import { createGameReducer, createSetup, defaultPlayerName, playerOnTurn, type GameState } from './game/state'
import type { Settings } from './game/types'
import { useI18n } from './i18n/context'
import { Globe } from './map/Globe'
import type { Map as MapLibreMap } from './map/maplibre'
import { codeFromUrl, loadProfile, loadRoomCode, ROOM_PARAM, saveProfile, saveRoomCode, type Profile } from './online/session'
import type { RoomEnd } from './online/useRoom'
import { EndScreen } from './ui/EndScreen'
import { GameScreen } from './ui/GameScreen'
import { JoinScreen } from './ui/online/JoinScreen'
import { OnlineRoom } from './ui/online/OnlineRoom'
import { OnlineStart } from './ui/online/OnlineStart'
import { SetupScreen, type PlayMode } from './ui/SetupScreen'

// Dev-only place inspector; the import is dropped from production builds.
const PlaceDebug =
  import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'places'
    ? lazy(() => import('./debug/PlaceDebug'))
    : null

const gameReducer = createGameReducer(defaultPlayerName)
const initialState = (): GameState => loadGame() ?? createSetup()

/**
 * The room code of a shared link (`?room=K7QX`), taken off the address so a reload doesn't reuse
 * it. Read once, when the app loads.
 */
const LINK_CODE = (() => {
  const code = codeFromUrl()
  if (code) {
    const url = new URL(location.href)
    url.searchParams.delete(ROOM_PARAM)
    history.replaceState(history.state, '', url)
  }
  return code
})()

export default function App() {
  const { t } = useI18n()
  const [state, dispatch] = useReducer(gameReducer, undefined, initialState)
  // Online: the room this device is in (kept across reloads), and what it joins with. A shared
  // link joins right away on a device that has a name; otherwise it asks for one first.
  const [roomCode, setRoomCode] = useState(() => {
    if (!LINK_CODE) return loadRoomCode()
    if (LINK_CODE !== loadRoomCode() && !loadProfile().name.trim()) return null
    saveRoomCode(LINK_CODE)
    return LINK_CODE
  })
  const [linkCode, setLinkCode] = useState(LINK_CODE)
  const [mode, setMode] = useState<PlayMode>(() => (LINK_CODE || roomCode ? 'online' : 'local'))
  const [profile, setProfile] = useState(loadProfile)
  const [onlineNotice, setOnlineNotice] = useState<string | null>(null)
  const [onlineBorders, setOnlineBorders] = useState(true)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  // Loaded right away, so it is usually ready before the setup is done.
  const { places, failed: placesFailed, load: loadPlaces } = usePlaces()
  const placesById = useMemo(() => new Map(places?.map((p) => [p.id, p])), [places])
  const pool = useMemo(() => places && poolOf(places), [places])
  const placeId = state.phase === 'playing' ? state.round.placeId : null
  // Every player has had a turn, the round isn't scored yet.
  const toReveal = state.phase === 'playing' && !playerOnTurn(state) && !state.round.result

  // A saved game whose place has left the dataset (e.g. after an update) can't go on.
  useEffect(() => {
    if (places && placeId && !placesById.has(placeId)) dispatch({ type: 'newGame' })
  }, [places, placesById, placeId])

  useEffect(() => saveGame(state), [state])

  // Counts game starts and ends. Starts from the restored phase, so a reload sends nothing.
  const prevPhase = useRef(state.phase)
  useEffect(() => {
    const event = gameEvent(prevPhase.current, state)
    prevPhase.current = state.phase
    if (event) trackEvent(event)
  }, [state])

  // Scores the round as soon as the place is there.
  const revealPlace = toReveal && placeId ? placesById.get(placeId) : undefined
  useEffect(() => {
    if (revealPlace && pool) dispatch({ type: 'reveal', geometry: revealPlace.geometry, pool })
  }, [revealPlace, pool])

  const startGame = useCallback(
    async (seed = randomSeed(), settings?: Partial<Omit<Settings, 'categories'>>) => {
      if (settings) dispatch({ type: 'updateSettings', settings })
      // Resolves immediately once loaded; rejects (shown by the setup screen) if loading fails.
      dispatch({ type: 'start', pool: poolOf(await loadPlaces()), seed })
    },
    [loadPlaces],
  )

  // After a reveal the places are loaded: it needed them.
  const nextRound = () => pool && dispatch({ type: 'nextRound', pool })
  // The end screen may come from a reload, before the places are there.
  const playAgain = () =>
    loadPlaces().then(
      (loaded) => dispatch({ type: 'playAgain', pool: poolOf(loaded), seed: randomSeed() }),
      (e: unknown) => console.warn(e), // shown by the end screen (`placesFailed`)
    )

  useEffect(() => {
    if (import.meta.env.DEV && map && window.__eingekreist) window.__eingekreist.startGame = startGame
  }, [map, startGame])

  const changeProfile = (p: Profile) => {
    setProfile(p)
    saveProfile(p)
  }
  const enterRoom = (code: string) => {
    setOnlineNotice(null)
    saveRoomCode(code)
    setRoomCode(code)
  }
  const exitRoom = useCallback(
    (reason: RoomEnd | null) => {
      // Replaced: the seat lives on in another tab, which a reload should return to.
      if (reason !== 'replaced') saveRoomCode(null)
      setRoomCode(null)
      // A taken name can be fixed on the join screen; anything else goes to the start screen.
      if (reason !== 'nameTaken') setLinkCode(null)
      setMode('online')
      setOnlineNotice(reason && t.online.errors[reason])
    },
    [t],
  )

  let screen: ReactNode
  if (PlaceDebug) {
    screen = map && (
      // Not ready until loaded (the screenshot script waits for data-ready).
      <Suspense fallback={<div data-ready="false" hidden />}>
        <PlaceDebug map={map} />
      </Suspense>
    )
  } else if (roomCode) {
    screen = (
      <OnlineRoom
        code={roomCode}
        profile={profile}
        map={map}
        placesById={placesById}
        placesFailed={placesFailed}
        onRetry={() => loadPlaces().catch((e: unknown) => console.warn(e))}
        onShowBorders={setOnlineBorders}
        onExit={exitRoom}
      />
    )
  } else if (linkCode) {
    screen = (
      <JoinScreen
        code={linkCode}
        profile={profile}
        onProfileChange={changeProfile}
        notice={onlineNotice}
        onJoin={() => enterRoom(linkCode)}
        onCancel={() => {
          setLinkCode(null)
          setOnlineNotice(null)
          setMode('online')
        }}
      />
    )
  } else if (state.phase === 'setup') {
    screen = (
      <SetupScreen
        state={state}
        dispatch={dispatch}
        onStart={() => startGame()}
        mode={mode}
        onModeChange={setMode}
        online={
          <OnlineStart
            profile={profile}
            onProfileChange={changeProfile}
            initialCode={LINK_CODE}
            notice={onlineNotice}
            onEnter={enterRoom}
          />
        }
      />
    )
  } else if (state.phase === 'finished') {
    screen = (
      <EndScreen players={state.players} rounds={state.rounds}>
        <div className="end__actions">
          <button type="button" className="button button--primary" title={t.end.playAgainHint} autoFocus onClick={playAgain}>
            {t.end.playAgain}
          </button>
          <button type="button" className="button button--secondary" onClick={() => dispatch({ type: 'newGame' })}>
            {t.end.newGame}
          </button>
        </div>
        {placesFailed && (
          <p className="hint hint--error" role="alert">
            {t.setup.loadError}
          </p>
        )}
      </EndScreen>
    )
  } else {
    screen = (
      <GameScreen
        key={state.round.number}
        state={state}
        place={placesById.get(state.round.placeId)}
        placesFailed={placesFailed}
        onRetry={() => loadPlaces().catch((e: unknown) => console.warn(e))}
        map={map}
        dispatch={dispatch}
        onNextRound={nextRound}
      />
    )
  }

  return (
    <div className="app">
      <Globe showBorders={roomCode ? onlineBorders : state.settings.showBorders} onMapReady={setMap} />
      {screen}
    </div>
  )
}
