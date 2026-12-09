import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import { formatNumber } from '@/utils/format.js'
import { AREA_OTHER } from '@/config/chartColors.js'
import './AreaDrill.css'

// "Where it happened" as one simple donut: one slice per circle (or division / subdivision, by what was searched),
// the total in the middle, and a list under it with the name, count and share. Click a slice or a row to open it:
// the same donut then shows the areas inside it. "Back" goes up again.
// tree: [{ name, color, value, children?: [...] }]; levels: e.g. ['Circle', 'Division', 'Subdivision']
const TAU = Math.PI * 2
const SIZE = 220, R = 104, r = 66
const arc = (a0, a1) => {
  if (a1 - a0 >= TAU - 1e-6) a1 = a0 + TAU - 1e-4
  const p = (a, rad) => `${(Math.sin(a) * rad).toFixed(2)} ${(-Math.cos(a) * rad).toFixed(2)}`
  const big = a1 - a0 > Math.PI ? 1 : 0
  return `M${p(a0, R)}A${R} ${R} 0 ${big} 1 ${p(a1, R)}L${p(a1, r)}A${r} ${r} 0 ${big} 0 ${p(a0, r)}Z`
}
// the areas inside one circle get steps of its colour, so they stay apart but still belong to it
const STEPS = [0, 30, -22, 50, -38, 64, 14, -10]
const LIST_ROWS = 4 // rows in the list under the donut before "Show all" (few, so the card fits the first screen)
const shade = (c, i) => { const s = STEPS[i % STEPS.length]; return s === 0 ? c : s > 0 ? `color-mix(in srgb, ${c} ${100 - s}%, #fff)` : `color-mix(in srgb, ${c} ${100 + s}%, #000)` }

export default function AreaDrill({ tree, levels, className = '' }) {
  const [path, setPath] = useState([]) // names opened so far, e.g. ['KOLAR']
  const [hot, setHot] = useState(null)
  const [all, setAll] = useState(false)

  let nodes = tree, parent = null
  for (const name of path) { parent = nodes.find((n) => n.name === name); nodes = parent?.children || [] }
  const depth = path.length
  const level = levels[depth] || ''
  const total = nodes.reduce((t, n) => t + n.value, 0)
  // Too many areas for their own colours: the biggest keep theirs, the rest share one grey "Other" slice.
  // The list under the donut still names every one of them.
  const items = nodes.map((n, i) => ({ ...n, fill: depth ? (i < STEPS.length - 1 ? shade(parent.color, i) : AREA_OTHER) : n.color }))
  const own = items.filter((n) => n.fill !== AREA_OTHER)
  const rest = items.filter((n) => n.fill === AREA_OTHER)
  const pie = rest.length > 1 ? [...own, { name: `Other (${rest.length})`, value: rest.reduce((t, n) => t + n.value, 0), fill: AREA_OTHER, other: true }] : items
  let a = 0
  const slices = pie.map((n) => { const a0 = a; a += (n.value / total) * TAU; return { ...n, a0, a1: a } })
  const focus = slices.find((n) => n.name === hot) || items.find((n) => n.name === hot)
  const pct = (v) => { const p = (v / total) * 100; return p < 1 ? '<1%' : `${Math.round(p)}%` }
  const open = (n) => { if (n.children?.length) { setPath([...path, n.name]); setHot(null); setAll(false) } }

  return (
    <ChartCard className={`ad-card ${className}`} icon="layers" title="Where it happened"
      subtitle={`Meters over contract demand by ${level.toLowerCase()}. Click a slice to see inside it`}
      table={{ columns: [level, 'Meters', 'Share'], rows: items.map((n) => [n.name, n.value, pct(n.value)]) }}>
      <nav className="ad-path" aria-label="Area">
        {depth > 0 && <button type="button" className="ad-back" onClick={() => { setPath(path.slice(0, -1)); setHot(null); setAll(false) }}>‹ Back</button>}
        <button type="button" className={depth ? 'ad-crumb' : 'ad-crumb on'} onClick={() => { setPath([]); setAll(false) }} disabled={!depth}>All {levels[0].toLowerCase()}s</button>
        {path.map((p, i) => (
          <span key={p}>›<button type="button" className={i === depth - 1 ? 'ad-crumb on' : 'ad-crumb'} onClick={() => { setPath(path.slice(0, i + 1)); setAll(false) }} disabled={i === depth - 1}>{p}</button></span>
        ))}
      </nav>

      <div className="ad" onPointerLeave={() => setHot(null)}>
        <svg key={path.join('|')} className="ad-donut" viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`} role="img"
          aria-label={`${formatNumber(total)} meters over contract demand in ${items.length} ${level.toLowerCase()}s`}>
          {slices.map((s, i) => (
            <path key={s.name} d={arc(s.a0, s.a1)} style={{ '--c': s.fill, '--i': i }}
              className={`ad-slice ${s.children?.length ? 'can' : ''} ${hot && hot !== s.name && !(s.other && rest.some((n) => n.name === hot)) ? 'dim' : ''} ${hot === s.name ? 'on' : ''}`}
              onPointerEnter={() => setHot(s.name)} onClick={() => open(s)}>
              <title>{`${s.name}: ${formatNumber(s.value)} meters (${pct(s.value)})`}</title>
            </path>
          ))}
          <text y="-4" className="ad-big">{formatNumber(focus ? focus.value : total)}</text>
          <text y="16" className="ad-small">{focus ? pct(focus.value) + ' of these' : 'meters over'}</text>
        </svg>

        <ul className="ad-list">
          {(all ? items : items.slice(0, LIST_ROWS)).map((n, i) => (
            <li key={n.name} style={{ '--c': n.fill, '--i': i }} className={hot && hot !== n.name ? 'dim' : ''}>
              <button type="button" onPointerEnter={() => setHot(n.name)} onFocus={() => setHot(n.name)} onBlur={() => setHot(null)}
                onClick={() => open(n)} disabled={!n.children?.length} title={n.children?.length ? `Open ${n.name}` : n.name}>
                <i aria-hidden="true" />
                <span>{n.name}</span>
                <b>{formatNumber(n.value)}</b>
                <em>{pct(n.value)}</em>
                {n.children?.length ? <svg className="ad-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg> : <s />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {items.length > LIST_ROWS && (
        <button type="button" className="ghost-btn show-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${items.length} ${level.toLowerCase()}s`}</button>
      )}
    </ChartCard>
  )
}
