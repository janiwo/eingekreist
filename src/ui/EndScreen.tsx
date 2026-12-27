import type { CSSProperties, ReactNode } from 'react'
import { leaders, ranking } from '../game/scoring'
import type { Player } from '../game/types'
import { useI18n } from '../i18n/context'

interface EndScreenProps {
  players: Player[]
  rounds: number
  /** „Play again“ and „New game“, or what fits instead (online, only the host decides). */
  children: ReactNode
}

/** The final ranking. */
export function EndScreen({ players, rounds, children }: EndScreenProps) {
  const { t } = useI18n()
  const top = leaders(players)
  return (
    <div className="screen">
      <section className="card end" data-testid="end" aria-labelledby="end-title">
        <p className="end__meta">
          {t.end.title} · {t.end.rounds(rounds)}
        </p>
        <h2 id="end-title" className="end__title">
          {top.length === 1 ? t.end.winner(top[0].name) : t.end.draw(top.map((p) => p.name))}
        </h2>
        <ol className="ranking">
          {ranking(players).map(({ player, rank }) => (
            <li
              key={player.id}
              className={rank === 1 ? 'ranking__first' : undefined}
              style={{ '--player-color': player.color } as CSSProperties}
            >
              <span className="ranking__rank">{t.end.rank(rank)}</span>
              <span className="player-tag">{player.name}</span>
              <span className="ranking__score">{t.end.points(player.score)}</span>
            </li>
          ))}
        </ol>
        {children}
      </section>
    </div>
  )
}
