import { ICONS } from '@/components/icons/Icons.jsx'
import { CONSUMER_COLORS } from '@/config/chartColors.js'
import { formatNumber, formatPercent } from '@/utils/format.js'
import { useCountUp } from '@/hooks/useCountUp.js'
import './EventStats.css'

function Count({ value }) {
  const ref = useCountUp(value, formatNumber)
  return <span ref={ref}>{formatNumber(value)}</span>
}

const shortDay = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

// Six headline figures in raised tiles with 3D numbers, all from the daily failure and restoration counts.
export default function EventStats({ summary: s }) {
  const short = s.failures - s.restorations
  const stats = [
    { key: 'failures', icon: 'powerOff', label: 'Power failures', value: <Count value={s.failures} />, note: `On ${s.eventDays} of ${s.totalDays} days` },
    { key: 'restorations', icon: 'power', label: 'Restorations', value: <Count value={s.restorations} />, note: 'Times supply came back' },
    { key: 'rate', icon: 'gauge', label: 'Restoration rate', value: s.restoreRate == null ? '—' : formatPercent(s.restoreRate, 0),
      note: s.restoreRate == null ? 'No failures' : short > 0 ? `${short} fewer than failures` : 'Every failure restored' },
    { key: 'eventDays', icon: 'calendar', label: 'Days with failures', value: <><Count value={s.eventDays} /><small className="es-of">/{s.totalDays}</small></>,
      note: `${formatPercent((s.eventDays / s.totalDays) * 100, 0)} of the days` },
    { key: 'peak', icon: 'trend', label: 'Worst day', value: <Count value={s.peak ? s.peak.failures : 0} />, note: s.peak ? shortDay(s.peak.day) : 'No failures' },
    { key: 'perDay', icon: 'pulse', label: 'Failures per day', value: s.perDay.toFixed(1), note: 'Average over the period' },
  ]
  return (
    <ul className="es" aria-label="Figures for the period">
      {stats.map((t, i) => (
        <li key={t.key} className="es-tile" style={{ '--c': CONSUMER_COLORS[t.key], '--i': i }}>
          <div className="es-face">
            <span className="es-top"><span className="es-ic" aria-hidden="true">{ICONS[t.icon]}</span><span className="es-label">{t.label}</span></span>
            <b className="es-value">{t.value}</b>
            <small className="es-note">{t.note}</small>
          </div>
        </li>
      ))}
    </ul>
  )
}
