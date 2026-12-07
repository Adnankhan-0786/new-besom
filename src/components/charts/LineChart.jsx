import { useState } from 'react'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import Tooltip from './Tooltip.jsx'

const PAD = { top: 14, right: 58, bottom: 28, left: 44 }

// One series over time. Crosshair snaps to the nearest day; arrow keys move it too.
// data: [{ date, value }]. markers: dot on every point (for short monthly series).
// moreRows(d): extra tooltip lines for a point, e.g. growth.
export default function LineChart({ data, color, label, height = 250, format = String, formatX = String, step = 10, markers = false, area = false, moreRows }) {
  const [box, width] = useElementWidth()
  const [at, setAt] = useState(null)

  const values = data.map((d) => d.value)
  const lo = Math.floor(Math.min(...values) / step) * step - step
  const hi = Math.ceil(Math.max(...values) / step) * step
  const ticks = []
  for (let v = lo; v <= hi; v += step) ticks.push(v)
  if (ticks.length > 6) for (let i = ticks.length - 2; i > 0; i -= 2) ticks.splice(i, 1)

  const w = Math.max(width - PAD.left - PAD.right, 10)
  const h = height - PAD.top - PAD.bottom
  const x = (i) => PAD.left + (i / (data.length - 1)) * w
  const y = (v) => PAD.top + h - ((v - lo) / (hi - lo)) * h
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join('')
  const last = data.length - 1
  const every = Math.ceil(data.length / Math.max(2, Math.floor(w / 70)))

  const pick = (e) => {
    const b = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - b.left - PAD.left) / w) * last)
    setAt(Math.max(0, Math.min(last, i)))
  }
  const keys = (e) => {
    if (e.key === 'ArrowRight') setAt((a) => Math.min(last, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setAt((a) => Math.max(0, (a ?? last + 1) - 1))
    else return
    e.preventDefault()
  }

  const tip = at == null ? null : {
    x: x(at), y: y(data[at].value), title: formatX(data[at].date),
    rows: [{ color, value: format(data[at].value), label }, ...(moreRows ? moreRows(data[at]) : [])],
  }

  return (
    <div className="plot" ref={box}>
      <svg width={width} height={height} role="img" aria-label={`${label}, ${formatX(data[0].date)} to ${formatX(data[last].date)}`}
        tabIndex={0} onPointerMove={pick} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={PAD.left} x2={PAD.left + w} y1={y(t)} y2={y(t)} />
            <text className="axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">{format(t)}</text>
          </g>
        ))}
        {data.map((d, i) => (i % every === 0 || i === last) && (i === last || last - i >= every / 2) && (
          <text key={i} className="axis" x={x(i)} y={height - 8} textAnchor="middle">{formatX(d.date)}</text>
        ))}
        {area && <path d={`${line}L${x(last)},${y(lo)}L${x(0)},${y(lo)}Z`} fill={color} opacity="0.08" />}
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="draw" />
        {(markers ? data : [data[last]]).map((d) => {
          const i = data.indexOf(d)
          return <circle key={i} cx={x(i)} cy={y(d.value)} r="4.5" fill={color} className="ring" />
        })}
        <text className="end-label" x={x(last) + 9} y={y(data[last].value)} dy="0.32em">{format(data[last].value)}</text>
        {at != null && (
          <g>
            <line className="crosshair" x1={x(at)} x2={x(at)} y1={PAD.top} y2={PAD.top + h} />
            <circle cx={x(at)} cy={y(data[at].value)} r="5" fill={color} className="ring" />
          </g>
        )}
      </svg>
      <Tooltip tip={tip} width={width} />
    </div>
  )
}
