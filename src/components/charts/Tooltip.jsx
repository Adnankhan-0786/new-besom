import { useState } from 'react'

// One floating readout per chart. Values lead, labels follow.
// rows: [{ color, value, label }]
export function useTooltip() {
  const [tip, setTip] = useState(null)
  const show = (x, y, title, rows) => setTip({ x, y, title, rows })
  const hide = () => setTip(null)
  return [tip, show, hide]
}

// place 'side': beside the point (flips left near the right edge). 'right' / 'left': always that side.
export default function Tooltip({ tip, width, place = 'side' }) {
  if (!tip) return null
  const flip = tip.x > width - 170
  const left = place === 'left' || (place === 'side' && flip)
  const transform = `translate(${left ? 'calc(-100% - 10px)' : '10px'}, -50%)`
  return (
    <div className="tip" role="status" style={{ left: tip.x, top: tip.y, transform }}>
      {tip.title && <p className="tip-title">{tip.title}</p>}
      {tip.rows.map((r) => (
        <p key={r.label} className="tip-row">
          {r.color && <i style={{ background: r.color }} />}
          <b>{r.value}</b><span>{r.label}</span>
        </p>
      ))}
    </div>
  )
}
