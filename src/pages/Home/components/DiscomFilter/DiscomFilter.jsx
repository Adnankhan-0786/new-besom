import { DISCOM_COLORS } from '@/config/chartColors.js'
import './DiscomFilter.css'

// Clickable DISCOM chips: show one DISCOM's zones, or all. Each chip carries its colour, so it is also the legend.
export default function DiscomFilter({ value, onChange }) {
  return (
    <div className="chips" role="group" aria-label="Show zones of">
      <button type="button" className="chip" aria-pressed={!value} onClick={() => onChange(null)}>All</button>
      {Object.entries(DISCOM_COLORS).map(([name, color]) => (
        <button key={name} type="button" className="chip" style={{ '--tone': color }} aria-pressed={value === name}
          onClick={() => onChange(value === name ? null : name)}>
          <i />{name}
        </button>
      ))}
    </div>
  )
}
