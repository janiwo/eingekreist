import { Fragment, useState, type Dispatch, type ReactNode } from 'react'
import { defaultPlayerName, playerName, setupProblems, type GameAction, type SetupState } from '../game/state'
import { MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '../game/types'
import { useI18n } from '../i18n/context'
import { dataSources } from '../map/dataSources'
import { HowToPlay } from './HowToPlay'
import { LanguageSwitch } from './LanguageSwitch'
import { SettingsFields } from './SettingsFields'
import { Swatches } from './Swatches'

export type PlayMode = 'local' | 'online'

interface SetupScreenProps {
  state: SetupState
  dispatch: Dispatch<GameAction>
  /** Starts the game; resolves once it has started or rejects if the places can't be loaded. */
  onStart: () => Promise<void>
  mode: PlayMode
  onModeChange: (mode: PlayMode) => void
  /** The online tab: creating or joining a room. */
  online: ReactNode
}

/** The start screen: one device (players and settings) or online (create or join a room). */
export function SetupScreen({ mode, onModeChange, online, ...local }: SetupScreenProps) {
  const { t } = useI18n()
  return (
    <main className="screen">
      <div className="card setup">
        <div className="setup-head">
          <h1 className="brand">{t.appName}</h1>
          <div className="setup-head__links">
            <HowToPlay />
            <LanguageSwitch />
          </div>
        </div>

        <div className="mode-switch" role="tablist" aria-label={t.online.mode}>
          {(['local', 'online'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              id={`mode-${m}`}
              aria-selected={mode === m}
              aria-controls="mode-panel"
              className="mode-switch__tab"
              onClick={() => onModeChange(m)}
            >
              {m === 'local' ? t.online.modeLocal : t.online.modeOnline}
            </button>
          ))}
        </div>

        <div id="mode-panel" role="tabpanel" aria-labelledby={`mode-${mode}`} className="setup__panel">
          {mode === 'local' ? <LocalSetup {...local} /> : online}
        </div>

        <p className="credits">
          {t.credits.label}{' '}
          {dataSources(t).map((c, i) => (
            <Fragment key={c.href}>
              {i > 0 && ' · '}
              <a href={c.href} target="_blank" rel="noopener">
                {c.name}
              </a>
            </Fragment>
          ))}
        </p>
      </div>
    </main>
  )
}

/** Players and settings for a game on this device. */
function LocalSetup({ state, dispatch, onStart }: Pick<SetupScreenProps, 'state' | 'dispatch' | 'onStart'>) {
  const { t } = useI18n()
  const { players, settings } = state
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const problems = setupProblems(state, defaultPlayerName)

  const start = () => {
    setStarting(true)
    setLoadFailed(false)
    onStart()
      .catch((e: unknown) => {
        console.warn(e)
        setLoadFailed(true)
      })
      .finally(() => setStarting(false))
  }

  return (
    <form
      className="setup__form"
      onSubmit={(e) => {
        e.preventDefault()
        start()
      }}
    >
      <section aria-labelledby="setup-players">
        <h2 id="setup-players">{t.setup.players}</h2>
        <ol className="player-list">
          {players.map((p, i) => {
            const name = playerName(p, i, defaultPlayerName)
            return (
              <li key={p.id} className="player-row">
                <button
                  type="button"
                  className="color-dot"
                  style={{ background: p.color }}
                  aria-label={t.setup.chooseColor(name)}
                  aria-expanded={colorPickerFor === p.id}
                  onClick={() => setColorPickerFor(colorPickerFor === p.id ? null : p.id)}
                />
                <input
                  className="text-input"
                  aria-label={t.setup.playerName(i + 1)}
                  value={p.name}
                  placeholder={defaultPlayerName(i + 1)}
                  maxLength={MAX_NAME_LENGTH}
                  autoComplete="off"
                  onChange={(e) => dispatch({ type: 'renamePlayer', id: p.id, name: e.target.value })}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t.setup.removePlayer(name)}
                  disabled={players.length <= MIN_PLAYERS}
                  onClick={() => dispatch({ type: 'removePlayer', id: p.id })}
                >
                  {t.setup.removeSymbol}
                </button>
                {colorPickerFor === p.id && (
                  <Swatches
                    label={t.setup.chooseColor(name)}
                    value={p.color}
                    onPick={(color) => {
                      dispatch({ type: 'setPlayerColor', id: p.id, color })
                      setColorPickerFor(null)
                    }}
                  />
                )}
              </li>
            )
          })}
        </ol>
        {players.length < MAX_PLAYERS && (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => dispatch({ type: 'addPlayer' })}
          >
            {t.setup.addPlayer}
          </button>
        )}
      </section>

      <SettingsFields
        settings={settings}
        onChange={(changes) => dispatch({ type: 'updateSettings', settings: changes })}
        onToggleCategory={(category) => dispatch({ type: 'toggleCategory', category })}
      />

      <div className="setup-footer">
        {problems.map((p) => (
          <p key={p} className="hint hint--error" role="alert">
            {t.setup.problems[p]}
          </p>
        ))}
        {loadFailed && (
          <p className="hint hint--error" role="alert">
            {t.setup.loadError}
          </p>
        )}
        <button type="submit" className="button button--primary" disabled={problems.length > 0 || starting}>
          {starting ? t.setup.loading : t.setup.start}
        </button>
      </div>
    </form>
  )
}
