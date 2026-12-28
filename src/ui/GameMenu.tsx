import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/context'
import { HowToPlay } from './HowToPlay'
import { LanguageSwitch } from './LanguageSwitch'

interface GameMenuProps {
  /** Off during a turn: the timer runs, and the instructions would hide the globe. */
  howToPlay: boolean
  /** The way out of the game, confirmed first: „New game“, or „Leave room“ online. */
  exit: ExitProps
}

interface ExitProps {
  label: string
  question: string
  confirm: string
  cancel: string
  onConfirm: () => void
  /** Can't be undone from here: leaving an online room. */
  danger?: boolean
}

/** The game bar's only button: a menu with how to play, the language and the way out. */
export function GameMenu({ howToPlay, exit }: GameMenuProps) {
  const { t } = useI18n()
  const menuId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const exitRef = useRef<HTMLDialogElement>(null)
  // Before a dialog opens: hiding the menu hands focus back to its button, where the dialog returns it.
  // A manual popover doesn't do that itself: focus inside the menu goes back by hand.
  const hideMenu = () => {
    const menu = menuRef.current
    if (!menu) return
    const hadFocus = menu.contains(document.activeElement)
    menu.hidePopover()
    if (hadFocus) buttonRef.current?.focus()
  }
  const [open, setOpen] = useState(false)

  // A manual popover closes on Escape only by hand.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hideMenu()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="icon-button icon-button--panel game-menu__button"
        popoverTarget={menuId}
        aria-label={t.game.menu}
        title={t.game.menu}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {/* While open, a layer under the menu (the menu lies in the top layer) takes the tap that
          closes it, so the tap never reaches the handover or the globe. Not the native light
          dismiss of `popover="auto"`: it closes on `pointerup` and lets the click through. */}
      {open &&
        createPortal(<div className="game-menu__shield" data-testid="menu-shield" onClick={hideMenu} />, document.body)}
      {/* A native popover above the map; Escape and a tap outside close it. */}
      <div
        ref={menuRef}
        id={menuId}
        popover="manual"
        role="group"
        aria-label={t.game.menu}
        className="card game-menu"
        onBeforeToggle={(e) => {
          if (e.newState === 'open' && buttonRef.current) placeBelow(e.currentTarget, buttonRef.current)
          setOpen(e.newState === 'open')
        }}
      >
        {howToPlay && (
          <HowToPlay className="game-menu__item" onOpen={hideMenu}>
            <MenuIcon>
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 0 1 4.8 1c0 1.7-2.3 2.2-2.3 3.5M12 17h.01" />
            </MenuIcon>
            {t.howToPlay.title}
          </HowToPlay>
        )}
        <div className="game-menu__row">
          <MenuIcon>
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </MenuIcon>
          {/* The switch's group carries the same name. */}
          <span className="game-menu__label" aria-hidden="true">
            {t.language}
          </span>
          <LanguageSwitch />
        </div>
        <hr className="game-menu__divider" />
        <button
          type="button"
          className={exit.danger ? 'game-menu__item game-menu__item--danger' : 'game-menu__item'}
          onClick={() => {
            hideMenu()
            exitRef.current?.showModal()
          }}
        >
          <MenuIcon>
            {exit.danger ? <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h10" /> : <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />}
          </MenuIcon>
          {exit.label}
        </button>
      </div>
      <ConfirmDialog ref={exitRef} {...exit} />
    </>
  )
}

/** Right below the menu button, flush with its right edge. */
function placeBelow(menu: HTMLElement, button: HTMLElement) {
  const r = button.getBoundingClientRect()
  menu.style.top = `${r.bottom + 8}px`
  menu.style.right = `${document.documentElement.clientWidth - r.right}px`
}

function MenuIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="game-menu__icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/** Asks before the game is left. Outside the menu, which is hidden while it shows. */
function ConfirmDialog({ ref, question, confirm, cancel, onConfirm }: ExitProps & { ref: Ref<HTMLDialogElement> }) {
  const questionId = useId()
  return (
    // Native modal: focus trap, Escape and backdrop come for free.
    <dialog ref={ref} className="card dialog" aria-labelledby={questionId}>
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
  )
}
