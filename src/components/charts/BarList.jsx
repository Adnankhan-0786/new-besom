import { useElementWidth } from '@/hooks/useElementWidth.js'
import Tooltip, { useTooltip } from './Tooltip.jsx'

// Horizontal bars, one per row, sorted as given. Value at the tip of each bar.
// rows: [{ label, value, color, note }]. note is shown in the hover box (e.g. the DISCOM).
// columns: split a long list into side-by-side columns (same scale), so the card stays short.
export default function BarList({ rows, format = String, max, unit = '', columns = 1, slim = false }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const top = max ?? Math.max(...rows.map((r) => r.value))

  const point = (e, r) => {
    const b = box.current.getBoundingClientRect()
    const x = e.clientX ? e.clientX - b.left : e.currentTarget.getBoundingClientRect().right - b.left
    const y = (e.clientY || e.currentTarget.getBoundingClientRect().top + 10) - b.top
    show(x, y, r.label, [{ color: r.color, value: `${format(r.value)}${unit}`, label: r.note || '' }])
  }

  return (
    <div className={`plot bar-list ${slim ? 'slim' : ''} ${columns > 1 ? 'cols' : ''}`} ref={box} onPointerLeave={hide}
      style={columns > 1 ? { '--cols': columns, '--rows': Math.ceil(rows.length / columns) } : undefined}>
      {rows.map((r) => (
        <div key={r.label} className="bar-row" tabIndex={0} onPointerMove={(e) => point(e, r)} onFocus={(e) => point(e, r)} onBlur={hide}
          aria-label={`${r.label}: ${format(r.value)}${unit}`}>
          <span className="bar-label">{r.label}</span>
          <span className="bar-track">
            <span className="bar" style={{ width: `${(r.value / top) * 100}%`, background: r.color }} />
            <span className="bar-value" style={{ left: `${(r.value / top) * 100}%` }}>{format(r.value)}{unit}</span>
          </span>
        </div>
      ))}
      <Tooltip tip={tip} width={width} />
    </div>
  )
}
