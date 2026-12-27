import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type Dispatch, type ReactNode } from 'react'
import { playerOnTurn, turnDeadline, type GameAction, type PlayingState } from '../game/state'
import { MAX_RADIUS_KM, MIN_RADIUS_KM, type Circle, type Place, type Player } from '../game/types'
import { wikipediaLink } from '../game/wikipedia'
import { useI18n } from '../i18n/context'
import { CATEGORY_THEME } from './categoryTheme'
import { CircleEditor } from '../map/CircleEditor'
import type { Map as MapLibreMap } from '../map/maplibre'
import { FOCUS_FLIGHT_MS, START_VIEW, zoomForRadius } from '../map/view'
import { HowToPlay } from './HowToPlay'
import { ignoreKeyRepeat } from './keys'
import { Reveal } from './Reveal'
import { TurnTimer } from './TurnTimer'

/** After shrinking to the minimum, zoom in until the two handles are this far apart. */
const MIN_RADIUS_HANDLE_GAP_PX = 32

interface GameScreenProps {
  state: PlayingState
  /** The round's place; `undefined` while the dataset is still loading. */
  place: Place | undefined
  /** Loading the dataset failed; `onRetry` tries again. */
  placesFailed: boolean
  onRetry: () => void
  map: MapLibreMap | null
  dispatch: Dispatch<GameAction>
  /** After the reveal: on to the next round (or the end of the game). */
  onNextRound: () => void
}

export function GameScreen({ state, place, placesFailed, onRetry, map, dispatch, onNextRound }: GameScreenProps) {
  const { t } = useI18n()
  const { round } = state
  const player = playerOnTurn(state)
  const headerRef = useRef<HTMLElement>(null)
  const playing = player !== null && round.turnStartedAt !== null
  const loadError = !place && placesFailed && <LoadError onRetry={onRetry} />

  let body: ReactNode
  if (!player) {
    // The app scores the round as soon as the place is there.
    body = round.result && place ? (
      <Reveal
        players={state.players}
        round={round}
        targetScore={state.settings.targetScore}
        result={round.result}
        place={place}
        map={map}
        headerRef={headerRef}
        onNext={onNextRound}
      />
    ) : (
      <Evaluating />
    )
  } else if (!playing) {
    body = (
      <Handover
        round={round.number}
        player={player}
        // The timer must not start before the player can see the place.
        ready={place !== undefined}
        loadError={loadError}
        onStart={() => dispatch({ type: 'startTurn', now: Date.now() })}
      />
    )
  } else {
    // Keyed by turn: nothing of the previous turn's editor survives.
    body = <Turn key={round.turns.length} state={state} player={player} map={map} dispatch={dispatch} />
  }

  return (
    <>
      {body}
      {/* Always rendered in the same place, so an open dialog survives the end of a turn. */}
      <header ref={headerRef} className="game-bar">
        {(playing || !player) && (
          <Prompt
            round={round}
            targetScore={state.settings.targetScore}
            player={player}
            revealed={!player}
            place={place}
            loadError={loadError}
          />
        )}
        <div className="game-bar__actions">
          {/* Not during a turn: the timer runs, and the dialog would hide the globe. */}
          {!playing && <HowToPlay compact />}
          <ConfirmButton
            label={t.game.newGame}
            symbol={t.game.newGameSymbol}
            question={t.game.confirmNewGame}
            confirm={t.game.confirm}
            cancel={t.game.cancel}
            onConfirm={() => dispatch({ type: 'newGame' })}
          />
        </div>
      </header>
    </>
  )
}

interface HandoverProps {
  round: number
  player: Player
  ready: boolean
  loadError: ReactNode
  onStart: () => void
}

/** Covers the globe until the next player takes the device. */
function Handover({ round, player, ready, loadError, onStart }: HandoverProps) {
  const { t } = useI18n()
  const buttonRef = useRef<HTMLButtonElement>(null)
  // The previous turn's controls are gone; give keyboard players a place to start. Only once
  // the button is enabled (a disabled button can't take the focus).
  useEffect(() => {
    if (ready) buttonRef.current?.focus({ preventScroll: true })
  }, [ready])

  return (
    <div className="screen screen--opaque">
      <div className="handover-wrap">
        <button
          type="button"
          className="card handover"
          data-testid="handover"
          style={{ '--player-color': player.color } as CSSProperties}
          ref={buttonRef}
          disabled={!ready}
          onKeyDown={ignoreKeyRepeat}
          onClick={onStart}
        >
          <span className="handover__meta">{t.game.round(round)}</span>
          <span className="handover__title">
            {t.game.handOver} <strong className="handover__name">{player.name}</strong>
          </span>
          <span className="handover__hint">{ready ? t.game.tapToStart : t.setup.loading}</span>
        </button>
        {loadError}
      </div>
    </div>
  )
}

interface PromptProps {
  round: Pick<PlayingState['round'], 'number' | 'category'>
  targetScore: number
  /** The player on turn, shown in the meta line; `null` when nobody is (reveal, online play). */
  player: Player | null
  /** During the reveal: a landmark's ⓘ shows. */
  revealed: boolean
  place: Place | undefined
  loadError: ReactNode
}

/** The round's place with its category, plus round and target score: the top of the game bar. */
export function Prompt({ round, targetScore, player, revealed, place, loadError }: PromptProps) {
  const { t, locale } = useI18n()
  const category = t.categories[round.category]
  const theme = CATEGORY_THEME[round.category]
  // A landmark's info, only during the reveal, only on request. The prompt remounts every round
  // (the screens are keyed by round), so every reveal starts folded.
  const info = revealed ? place?.info : undefined
  const [infoOpen, setInfoOpen] = useState(false)
  const infoButtonRef = useRef<HTMLButtonElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)

  // Escape folds the info, unless a dialog is open (Escape is closing that).
  useEffect(() => {
    if (!infoOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      if (infoRef.current?.contains(document.activeElement)) infoButtonRef.current?.focus({ preventScroll: true })
      setInfoOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [infoOpen])

  const link = info && wikipediaLink(info, locale)
  return (
    <div
      className="prompt"
      data-testid="prompt"
      data-ready={place !== undefined}
      style={{ '--category-color': theme.color } as CSSProperties}
    >
      <span className="prompt__icon" aria-hidden="true">
        {theme.icon}
      </span>
      <div className="prompt__body">
        <span className="prompt__text">
          <span className="prompt__category">
            {category.label}
            <span className="sr-only">: </span>
          </span>
          <span className="prompt__place">
            <strong>{place ? place.name[locale] : t.game.placeLoading}</strong>
            {place?.qualifier && <span className="prompt__qualifier"> ({place.qualifier[locale]})</span>}
            {info && (
              <>
                {' '}
                <button
                  ref={infoButtonRef}
                  type="button"
                  className="prompt__info-toggle"
                  aria-label={t.reveal.about}
                  title={t.reveal.about}
                  aria-expanded={infoOpen}
                  aria-controls="place-info"
                  onClick={() => setInfoOpen((open) => !open)}
                >
                  <span aria-hidden="true">{t.reveal.aboutSymbol}</span>
                </button>
              </>
            )}
          </span>
        </span>
        <span className="prompt__meta">
          {player && (
            <>
              <span className="player-tag nowrap" style={{ '--player-color': player.color } as CSSProperties}>
                {t.game.onTurn(player.name)}
              </span>{' '}
              ·{' '}
            </>
          )}
          <span className="nowrap">{t.game.round(round.number)}</span> ·{' '}
          <span className="nowrap">{t.game.targetScore(targetScore)}</span>
        </span>
        {loadError}
      </div>
      {/* Lies over the globe: the reveal leaves it out of the bar's height (gameBarBottom). */}
      {info && link && (
        <div ref={infoRef} id="place-info" className="prompt__info" data-testid="place-info" hidden={!infoOpen}>
          <p>
            {info.summary[locale]}{' '}
            <a href={link.url} target="_blank" rel="noopener noreferrer" hrefLang={link.lang}>
              {t.reveal.wikipedia(link.lang)}
              <span aria-hidden="true">&nbsp;{t.reveal.externalSymbol}</span>
              <span className="sr-only"> {t.reveal.newTab}</span>
            </a>
          </p>
        </div>
      )}
    </div>
  )
}

interface TurnProps {
  state: PlayingState
  player: Player
  map: MapLibreMap | null
  dispatch: Dispatch<GameAction>
}

function Turn({ state, player, map, dispatch }: TurnProps) {
  const setCircle = useCallback((c: Circle) => dispatch({ type: 'setDraft', circle: c }), [dispatch])
  return (
    <TurnControls
      map={map}
      circle={state.round.draft}
      color={player.color}
      deadline={turnDeadline(state)}
      onChange={setCircle}
      onTimeUp={(now) => dispatch({ type: 'timeUp', now })}
      onSubmit={() => dispatch({ type: 'submitTurn' })}
    />
  )
}

interface TurnControlsProps {
  map: MapLibreMap | null
  /** The circle placed so far. */
  circle: Circle | null
  color: string
  /** When time runs out (ms since the epoch, this device's clock); `null` without a time limit. */
  deadline: number | null
  onChange: (circle: Circle) => void
  onTimeUp: (now: number) => void
  onSubmit: () => void
}

/** One player's turn: the circle editor on the globe, the radius, the timer and „Submit“. */
export function TurnControls({ map, circle, color, deadline, onChange, onTimeUp, onSubmit }: TurnControlsProps) {
  const { t } = useI18n()

  // Shrinks the circle to the minimum radius and zooms in (never out) until its handles separate.
  const shrinkToMin = () => {
    if (!circle) return
    onChange({ ...circle, radiusKm: MIN_RADIUS_KM })
    if (!map) return
    const zoom = Math.min(map.getMaxZoom(), zoomForRadius(MIN_RADIUS_KM, MIN_RADIUS_HANDLE_GAP_PX, circle.center[1]))
    // flyTo, not easeTo: easeTo blends center and zoom linearly, so most of the visible panning
    // lands at the end (zoom first, then pan). flyTo keeps the on-screen motion even.
    if (zoom > map.getZoom()) map.flyTo({ center: circle.center, zoom, duration: FOCUS_FLIGHT_MS })
  }

  // Every player starts from the same view (spec §2).
  useEffect(() => {
    if (!map) return
    map.stop()
    map.jumpTo(START_VIEW)
    // Keyboard players continue right on the globe (the handover button they used is gone).
    map.getCanvas().focus({ preventScroll: true })
  }, [map])

  useEffect(() => {
    if (!import.meta.env.DEV || !window.__eingekreist) return
    window.__eingekreist.setCircle = onChange
    return () => {
      if (window.__eingekreist) delete window.__eingekreist.setCircle
    }
  }, [map, onChange])

  return (
    <>
      {map && <CircleEditor map={map} circle={circle} onChange={onChange} color={color} />}

      <footer className="turn-bar">
        <div className="radius-row">
          <div className="radius-readout" role="status" aria-live="polite">
            {circle ? (
              <>
                {t.circle.radius}: <strong>{t.formatKm(circle.radiusKm)}</strong>
                <RadiusLimitBadge radiusKm={circle.radiusKm} />
              </>
            ) : (
              t.circle.placeHint
            )}
          </div>
          <button
            type="button"
            className="icon-button icon-button--panel min-radius-button"
            aria-label={t.circle.minRadius}
            title={t.circle.minRadius}
            disabled={!circle || circle.radiusKm <= MIN_RADIUS_KM}
            onClick={shrinkToMin}
          >
            <TargetIcon />
          </button>
        </div>
        <div className="turn-actions">
          {deadline !== null && <TurnTimer deadline={deadline} onTimeUp={onTimeUp} />}
          <button type="button" className="button button--primary" disabled={!circle} onClick={onSubmit}>
            {t.game.submit}
          </button>
        </div>
      </footer>
    </>
  )
}

/** „min“ or „max“ next to the radius when it is at a limit (spec §2). */
function RadiusLimitBadge({ radiusKm }: { radiusKm: number }) {
  const { t } = useI18n()
  const label = radiusKm <= MIN_RADIUS_KM ? t.circle.atMin : radiusKm >= MAX_RADIUS_KM ? t.circle.atMax : null
  if (!label) return null
  return (
    <>
      {' '}
      <span className="radius-limit" data-testid="radius-limit">
        {label}
      </span>
    </>
  )
}

/** A small target: a dot inside two rings. */
function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}

/** Every player has had a turn; the round is being scored (the prompt shows a load error, if any). */
/** The place data didn't load; with a retry. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <span className="load-error" role="alert">
      {t.game.loadError}{' '}
      <button type="button" className="link-button" onClick={onRetry}>
        {t.game.retry}
      </button>
    </span>
  )
}

/** While the round's place is still loading. */
export function Evaluating() {
  const { t } = useI18n()
  return (
    <div className="screen screen--opaque">
      <p className="hint" data-ready="false">
        {t.reveal.evaluating}
      </p>
    </div>
  )
}

interface ConfirmButtonProps {
  label: string
  /** In place of the label on narrow screens. */
  symbol: string
  question: string
  confirm: string
  cancel: string
  onConfirm: () => void
}

/** A game bar button that asks first: „New game“, or „Leave room“ online. */
export function ConfirmButton({ label, symbol, question, confirm, cancel, onConfirm }: ConfirmButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const questionId = useId()
  return (
    <>
      <button
        type="button"
        className="button button--secondary button--panel button--small new-game-button"
        // The label shrinks to a symbol on narrow screens; the name stays.
        aria-label={label}
        onClick={() => dialogRef.current?.showModal()}
      >
        <span className="new-game-button__label">{label}</span>
        <span className="new-game-button__symbol" aria-hidden="true">
          {symbol}
        </span>
      </button>
      {/* Native modal: focus trap, Escape and backdrop come for free. */}
      <dialog ref={dialogRef} className="card dialog" aria-labelledby={questionId}>
        <p id={questionId}>{question}</p>
        <form method="dialog" className="dialog__actions">
          <button className="button button--secondary" autoFocus>
            {cancel}
          </button>
          <button type="button" className="button button--primary" onClick={onConfirm}>
            {confirm}
          </button>
        </form>
      </dialog>
    </>
  )
}
