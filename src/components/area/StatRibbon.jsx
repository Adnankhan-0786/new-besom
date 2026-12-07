import { ICONS } from '@/components/icons/Icons.jsx'
import { useCountUp } from '@/hooks/useCountUp.js'
import './StatRibbon.css'

function Count({ value, format }) {
  const ref = useCountUp(value, format)
  return <span ref={ref}>{format(value)}</span>
}

// The headline figures as a row of cards, each with a chip for the change since the day before.
// items: [{ key, icon, label, value (number), format, unit, note, color, change: { text, tone: 'up-bad' | 'down-good' | 'up' | 'down' | 'same' } }]
export default function StatRibbon({ items, label }) {
  return (
    <ul className="sr" aria-label={label}>
      {items.map((t, i) => (
        <li key={t.key} className="sr-cell" style={{ '--c': t.color, '--i': i }}>
          <span className="sr-ic" aria-hidden="true">{ICONS[t.icon]}</span>
          <div className="sr-body">
            <span className="sr-label">{t.label}</span>
            <b className="sr-value">
              {typeof t.value === 'number' ? <Count value={t.value} format={t.format} /> : t.value}
              {t.unit && <small>{t.unit}</small>}
            </b>
            <span className="sr-foot">
              {t.change && <em className={`sr-chg ${t.change.tone}`}>{t.change.text}</em>}
              {t.note && <span className="sr-note">{t.note}</span>}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}
