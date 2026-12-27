import { PLAYER_COLORS } from '../game/state'
import { useI18n } from '../i18n/context'

interface SwatchesProps {
  label: string
  value: string
  /** Colors someone else has: shown, but can't be picked (online). */
  taken?: readonly string[]
  onPick: (color: string) => void
}

/** The player colors to pick from, below a player's color dot. */
export function Swatches({ label, value, taken = [], onPick }: SwatchesProps) {
  const { t } = useI18n()
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {PLAYER_COLORS.map((color, i) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={t.setup.colorNames[i]}
          className="swatch"
          style={{ background: color }}
          disabled={value !== color && taken.includes(color)}
          onClick={() => onPick(color)}
        />
      ))}
    </div>
  )
}
