import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Circle, Place, Player } from '../../game/types'
import { useI18n } from '../../i18n/context'
import type { Map as MapLibreMap } from '../../map/maplibre'
import type { ClientMessage } from '../../online/protocol'
import type { RoomView, RoundView } from '../../online/room'
import { loadDraft, saveDraft } from '../../online/session'
import { Evaluating, LoadError, Prompt, TurnControls } from '../GameScreen'
import { GameMenu } from '../GameMenu'
import { Reveal } from '../Reveal'
import { TurnTimer } from '../TurnTimer'

interface OnlineGameScreenProps {
  /** A view with a game. */
  view: RoomView
  connected: boolean
  place: Place | undefined
  placesFailed: boolean
  onRetry: () => void
  map: MapLibreMap | null
  /** Server clock minus this device's clock (ms). */
  clockOffset: number
  send: (msg: ClientMessage) => boolean
  onLeave: () => void
}

/** One round of an online game: everyone draws at once, then the reveal and the ready check. */
export function OnlineGameScreen({ view, connected, place, placesFailed, onRetry, map, clockOffset, send, onLeave }: OnlineGameScreenProps) {
  const { t } = useI18n()
  const { round, players } = view.game!
  const me = view.you
  const headerRef = useRef<HTMLElement>(null)
  // Shown as submitted right away; the room's confirmation follows. After a reconnect only the
  // room's word counts: the circle may have been lost on the way.
  const [submittedHere, setSubmittedHere] = useState(false)
  const [wasConnected, setWasConnected] = useState(connected)
  if (connected !== wasConnected) {
    setWasConnected(connected)
    if (connected) setSubmittedHere(false)
  }
  const submitted = submittedHere || round.submittedIds.includes(me)
  const drawing = !round.result && round.playerIds.includes(me) && !submitted
  const deadline = round.deadline === null ? null : round.deadline - clockOffset
  const loadError = !place && placesFailed && <LoadError onRetry={onRetry} />

  let body: ReactNode
  if (round.result) {
    const canReady = round.readyRequired.includes(me)
    const ready = round.readyIds.includes(me)
    const next = {
      label: !canReady ? t.online.watching : ready ? t.online.waitingForOthers : t.online.ready,
      disabled: !canReady || ready,
    }
    body = place ? (
      <Reveal
        players={players}
        round={{ number: round.number, turns: round.result.turns }}
        targetScore={view.settings.targetScore}
        result={round.result}
        place={place}
        map={map}
        headerRef={headerRef}
        onNext={() => send({ type: 'ready' })}
        next={next}
        readyIds={round.readyIds}
      />
    ) : (
      <Evaluating />
    )
  } else if (drawing) {
    body = (
      <OnlineTurn
        code={view.code}
        round={round}
        color={players.find((p) => p.id === me)?.color ?? '#fff'}
        map={map}
        deadline={deadline}
        send={send}
        onSubmitted={() => setSubmittedHere(true)}
      />
    )
  } else {
    body = <Waiting round={round} players={players} me={me} deadline={deadline} />
  }

  return (
    <>
      {body}
      <header ref={headerRef} className="game-bar">
        <Prompt
          round={round}
          targetScore={view.settings.targetScore}
          player={null}
          revealed={round.result !== null}
          place={place}
          loadError={loadError}
        />
        <div className="game-bar__actions">
          <GameMenu
            howToPlay={!drawing}
            exit={{
              label: t.online.leave,
              question: t.online.confirmLeave,
              confirm: t.online.confirmLeaveButton,
              cancel: t.online.stay,
              onConfirm: onLeave,
              danger: true,
            }}
          />
        </div>
      </header>
    </>
  )
}

interface OnlineTurnProps {
  code: string
  round: RoundView
  color: string
  map: MapLibreMap | null
  deadline: number | null
  send: (msg: ClientMessage) => boolean
  onSubmitted: () => void
}

/**
 * This player's turn. The placed circle stays on the device (a reload keeps it) and goes to the
 * room only on submit, or when time runs out: then it counts as submitted, like in the hotseat
 * game. A device that is offline at that moment doesn't submit.
 */
function OnlineTurn({ code, round, color, map, deadline, send, onSubmitted }: OnlineTurnProps) {
  const where = { code, round: round.number, placeId: round.placeId }
  const [circle, setCircle] = useState<Circle | null>(() => loadDraft(where))

  return (
    <TurnControls
      map={map}
      circle={circle}
      color={color}
      deadline={deadline}
      onChange={(c) => {
        setCircle(c)
        saveDraft(where, c)
      }}
      onTimeUp={() => {
        if (circle) send({ type: 'draft', circle })
      }}
      onSubmit={() => {
        if (circle && send({ type: 'submit', circle })) {
          saveDraft(where, null)
          onSubmitted()
        }
      }}
    />
  )
}

interface WaitingProps {
  round: RoundView
  players: Player[]
  me: string
  deadline: number | null
}

/** After submitting (or while out in sudden death): who is still drawing. */
function Waiting({ round, players, me, deadline }: WaitingProps) {
  const { t } = useI18n()
  const inRound = players.filter((p) => round.playerIds.includes(p.id))
  const missing = inRound.filter((p) => !round.submittedIds.includes(p.id) && p.id !== me)
  return (
    <div className="waiting-wrap">
      <section className="card waiting" data-testid="waiting" aria-labelledby="waiting-title">
        <h2 id="waiting-title" className="waiting__title">
          {round.playerIds.includes(me) ? t.online.submitted : t.online.out}
        </h2>
        {missing.length > 0 && (
          <p className="waiting__status" role="status">
            {t.online.waitingFor(missing.map((p) => p.name))}
          </p>
        )}
        <ul className="waiting__players">
          {inRound.map((p) => {
            const done = round.submittedIds.includes(p.id) || p.id === me
            return (
              <li key={p.id} style={{ '--player-color': p.color } as CSSProperties}>
                <span className="player-tag">{p.name}</span>
                <span className={done ? 'waiting__done' : 'waiting__open'}>{done ? `✓ ${t.online.hasSubmitted}` : t.online.drawing}</span>
              </li>
            )
          })}
        </ul>
        {deadline !== null && <TurnTimer deadline={deadline} onTimeUp={() => {}} />}
      </section>
    </div>
  )
}
