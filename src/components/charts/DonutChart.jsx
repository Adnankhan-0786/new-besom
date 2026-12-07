import { useRef, useState } from 'react'
import Tooltip from './Tooltip.jsx'

// Parts of one whole. 2px gaps between segments; every part named with its value beside the ring.
// Hover or focus a part: it lifts, the others fade, and a box beside it gives the details.
// parts: [{ label, value, color }], values add up to `total`.
// tipRows(part): lines for that box; defaults to the formatted value.
// onSelect(label) (optional): clicking a part or its list row picks it; `selected` marks the picked one.
export default function DonutChart({ parts, total = 100, format = String, formatCenter = format, centerValue, centerLabel, tipRows, onSelect, selected, size = 176 }) {
  const box = useRef(null)
  const [at, setAt] = useState(null)
  const [tip, setTip] = useState(null)
  const r = size / 2 - 14
  const c = 2 * Math.PI * r
  const gap = 2

  let run = 0
  const segs = parts.map((p) => {
    const len = (p.value / total) * c
    const seg = { ...p, len, start: run, mid: ((run + len / 2) / c) * 2 * Math.PI - Math.PI / 2 }
    run += len
    return seg
  })

  const rowsFor = (p) => (tipRows ? tipRows(p) : [{ color: p.color, value: format(p.value), label: '' }])
  // The box sits just outside the ring at the middle of the part, opening away from the centre,
  // so the number in the middle stays visible.
  const open = (i) => {
    const svg = box.current.querySelector('svg').getBoundingClientRect()
    const b = box.current.getBoundingClientRect()
    const R = r + 14
    const cos = Math.cos(segs[i].mid), sin = Math.sin(segs[i].mid)
    setAt(i)
    setTip({
      x: svg.left - b.left + size / 2 + cos * R, y: svg.top - b.top + size / 2 + sin * R,
      side: cos >= 0 ? 'right' : 'left', title: parts[i].label, rows: rowsFor(parts[i]),
    })
  }
  const onMove = (i) => () => { if (at !== i) open(i) }
  const onFocus = (i) => () => open(i)
  const close = () => { setAt(null); setTip(null) }

  return (
    <div className="donut plot" ref={box} onPointerLeave={close}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={parts.map((p) => `${p.label} ${format(p.value)}`).join(', ')}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {segs.map((s, i) => (
            <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={at === i ? 24 : 18}
              strokeDasharray={`${Math.max(0, s.len - gap)} ${c}`} strokeDashoffset={-s.start}
              className={`seg ${at != null && at !== i ? 'dim' : ''}`} onPointerMove={onMove(i)}
              onClick={onSelect ? () => onSelect(s.label) : undefined} />
          ))}
        </g>
        <text x="50%" y="47%" textAnchor="middle" className="donut-value">{at == null ? centerValue : formatCenter(parts[at].value)}</text>
        <text x="50%" y="60%" textAnchor="middle" className="donut-label">{at == null ? centerLabel : parts[at].label}</text>
      </svg>
      <ul className="donut-legend">
        {parts.map((p, i) => (
          <li key={p.label} tabIndex={0} className={`${at === i ? 'on' : ''} ${selected === p.label ? 'picked' : ''} ${onSelect ? 'pickable' : ''}`}
            onFocus={onFocus(i)} onBlur={close} onPointerEnter={onFocus(i)}
            onClick={onSelect ? () => onSelect(p.label) : undefined}
            onKeyDown={onSelect ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(p.label) } } : undefined}
            aria-pressed={onSelect ? selected === p.label : undefined}>
            <i style={{ background: p.color }} /><span>{p.label}</span><b>{format(p.value)}</b>
          </li>
        ))}
      </ul>
      <Tooltip tip={tip} place={tip?.side} />
    </div>
  )
}
