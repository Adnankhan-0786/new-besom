import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { KPI_COLORS } from '@/config/chartColors.js'
import { formatNumber } from '@/utils/format.js'
import './NetworkFountain.css'

// Headline figures as one picture: DISCOM at the top, its zones, circles and sections
// spreading below like a fountain. Hover a level or a DISCOM to light up its part.
// All from the database (src/api/dashboard.js). A count is null when the table has no such column, shown as —.
//   counts:  { discom, zones, circles, sections }
//   network: per DISCOM { discom, color, zones, circles, sections }
//   people:  { consumers, active }  active is null while it loads

const W = 760, H = 452, CX = 380, TOP = 82
const LEVELS = [
  { key: 'discom', label: 'DISCOM', icon: 'building' },
  { key: 'zones', label: 'Zones', icon: 'zone' },
  { key: 'circles', label: 'Circles', icon: 'circle' },
  { key: 'sections', label: 'Sections', icon: 'section' },
]
// Pill: top y and width. Fan: starts behind the pill's middle, ends on a wider line below.
const PILL_H = 64
const PILL = { zones: { y: 166, w: 236 }, circles: { y: 256, w: 252 }, sections: { y: 346, w: 268 } }
const FAN = { zones: { y: 330, from: 120, to: 640 }, circles: { y: 412, from: 84, to: 676 }, sections: { y: 414, from: 46, to: 714 } }
const DOTS_PER_ROW = 36
const ARC = { cy: 262, rx: 262, ry: 186 } // fading semicircle around the DISCOM

const range = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1)))
// Leaves the pill sideways, then bends down to its end point.
const fanPath = (y0, x, y1) => `M${CX} ${y0} C${(CX + (x - CX) * 0.55).toFixed(0)} ${y0} ${x} ${y1 - 46} ${x} ${y1}`
const semi = (rx, ry) => `M${CX - rx} ${ARC.cy} A${rx} ${ry} 0 0 1 ${CX + rx} ${ARC.cy}`

// Split n dots among DISCOMs in proportion to their sections (largest remainder).
function dotOwners(network, n) {
  const total = network.reduce((t, d) => t + d.sections, 0)
  if (!total) return []
  const raw = network.map((d) => (d.sections / total) * n)
  const counts = raw.map(Math.floor)
  raw.map((r, i) => [r - counts[i], i]).sort((a, b) => b[0] - a[0])
    .slice(0, n - counts.reduce((t, c) => t + c, 0)).forEach(([, i]) => counts[i]++)
  return network.flatMap((d, i) => Array(counts[i]).fill(d.discom))
}

// Faint transmission tower drawn behind the fountain.
function Tower({ x, y, s, opacity }) {
  const lv = [0, 16, 32, 52, 72, 96, 124, 150]
  const half = (v) => 4 + v * 0.17
  let d = `M0 0 L${-half(150)} 150 M0 0 L${half(150)} 150 M-34 18 H34 M-26 40 H26 M-34 18 l6 -6 M34 18 l-6 -6`
  lv.slice(1).forEach((v, i) => { const a = lv[i]; d += ` M${-half(a)} ${a} L${half(v)} ${v} M${half(a)} ${a} L${-half(v)} ${v}` })
  return <path d={d} transform={`translate(${x} ${y}) scale(${s})`} className="nf-tower" opacity={opacity} />
}

export default function NetworkFountain({ counts, network, people }) {
  const [level, setLevel] = useState(null)
  const [discom, setDiscom] = useState(null)
  const owners = dotOwners(network, DOTS_PER_ROW * 2)
  const colorOf = Object.fromEntries(network.map((d) => [d.discom, d.color]))
  const focus = discom && network.find((d) => d.discom === discom)
  const fanCount = { zones: Math.min(counts.zones || 0, 40), circles: Math.min(counts.circles || 0, 40), sections: DOTS_PER_ROW }
  const dim = (k) => (level && level !== k ? 'dim' : '')
  const hover = (k) => ({ onMouseEnter: () => setLevel(k), onMouseLeave: () => setLevel(null), onFocus: () => setLevel(k), onBlur: () => setLevel(null) })
  const dotX = range(FAN.sections.from, FAN.sections.to, DOTS_PER_ROW)
  const activeShare = people.active != null && people.consumers ? (people.active / people.consumers) * 100 : 0

  return (
    <section className="nf" aria-label="Network at a glance">
      {/* soft waves behind the whole card */}
      <svg className="nf-bg" viewBox="0 0 1200 460" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 300 C180 250 300 380 520 420 L520 460 L0 460Z" fill="#dbe8fb" opacity=".55" />
        <path d="M0 360 C200 320 330 440 600 460 L0 460Z" fill="#cfe0f8" opacity=".5" />
        <path d="M760 0 C900 50 1020 20 1200 90 L1200 0Z" fill="#e2ecfb" opacity=".7" />
        <path d="M0 330 C200 280 330 410 560 440" stroke="#c6d9f4" strokeWidth="1.2" fill="none" />
        <path d="M780 30 C920 80 1040 50 1200 120" stroke="#d3e2f6" strokeWidth="1.2" fill="none" />
      </svg>

      {/* left: the four levels as steps */}
      <ol className="nf-steps">
        {LEVELS.map((l, i) => (
          <li key={l.key} className={`${dim(l.key)} ${level === l.key ? 'on' : ''}`} style={{ '--c': KPI_COLORS[l.key], '--i': i }} tabIndex={0} {...hover(l.key)}>
            <span className="nf-ic">{ICONS[l.icon]}</span>
            <span><b>{formatNumber(counts[l.key])}</b>{l.label}</span>
          </li>
        ))}
      </ol>

      {/* centre: the fountain */}
      <div className="nf-stage">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${formatNumber(counts.discom)} DISCOMs, ${counts.zones} zones, ${counts.circles} circles, ${formatNumber(counts.sections)} sections`}>
          <defs>
            <linearGradient id="nfArc" gradientUnits="userSpaceOnUse" x1="0" y1={ARC.cy - ARC.ry} x2="0" y2={ARC.cy}>
              <stop offset="0" stopColor={KPI_COLORS.discom} stopOpacity=".95" />
              <stop offset=".6" stopColor={KPI_COLORS.discom} stopOpacity=".4" />
              <stop offset="1" stopColor={KPI_COLORS.discom} stopOpacity="0" />
            </linearGradient>
            {[1, 2, 3].map((k) => (
              <linearGradient key={k} id={`nfEcho${k}`} gradientUnits="userSpaceOnUse" x1="0" y1={ARC.cy - ARC.ry - k * 26} x2="0" y2={ARC.cy}>
                <stop offset="0" stopColor={KPI_COLORS.discom} stopOpacity={[0, .3, .18, .1][k]} />
                <stop offset="1" stopColor={KPI_COLORS.discom} stopOpacity="0" />
              </linearGradient>
            ))}
            <radialGradient id="nfRay" gradientUnits="userSpaceOnUse" cx={CX} cy={TOP} r="250">
              <stop offset=".25" stopColor={KPI_COLORS.discom} stopOpacity=".28" />
              <stop offset="1" stopColor={KPI_COLORS.discom} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nfFace" cx=".4" cy=".3" r=".8">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".6" stopColor="#eef5ff" />
              <stop offset="1" stopColor="#d4e5fd" />
            </radialGradient>
            <linearGradient id="nfRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#9cc6ff" />
              <stop offset=".5" stopColor={KPI_COLORS.discom} />
              <stop offset="1" stopColor="#7dd3c0" />
            </linearGradient>
            <radialGradient id="nfGlow">
              <stop offset=".55" stopColor={KPI_COLORS.discom} stopOpacity=".28" />
              <stop offset="1" stopColor={KPI_COLORS.discom} stopOpacity="0" />
            </radialGradient>
            {LEVELS.map(({ key }) => (
              <g key={key}>
                <linearGradient id={`nfPill-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="1" stopColor={KPI_COLORS[key]} stopOpacity=".14" />
                </linearGradient>
                <linearGradient id={`nfIc-${key}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={KPI_COLORS[key]} stopOpacity=".7" />
                  <stop offset="1" stopColor={KPI_COLORS[key]} />
                </linearGradient>
              </g>
            ))}
          </defs>

          <Tower x={640} y={-6} s={0.95} opacity={0.5} />
          <Tower x={110} y={20} s={0.55} opacity={0.3} />

          {/* fading semicircle with echoes and short rays around the DISCOM */}
          <g className={`nf-halo ${dim('discom')}`}>
            {[3, 2, 1].map((k) => <path key={k} d={semi(ARC.rx + k * 36, ARC.ry + k * 26)} stroke={`url(#nfEcho${k})`} />)}
            {range(0.07, 0.93, 27).map((t, i) => {
              const a = Math.PI * t
              return <path key={i} d={`M${CX} ${TOP + 20} L${(CX - ARC.rx * 0.9 * Math.cos(a)).toFixed(0)} ${(ARC.cy - ARC.ry * 0.9 * Math.sin(a)).toFixed(0)}`} stroke="url(#nfRay)" />
            })}
            <path className="nf-arc" d={semi(ARC.rx, ARC.ry)} stroke="url(#nfArc)" />
          </g>

          {/* fans: each level spreads into its parts */}
          {['zones', 'circles', 'sections'].map((k) => (
            <g key={k} className={`nf-fan ${dim(k)}`} stroke={KPI_COLORS[k]}>
              {range(FAN[k].from, FAN[k].to, fanCount[k]).map((x, i) => (
                <path key={i} d={fanPath(PILL[k].y + PILL_H / 2, x, FAN[k].y)} />
              ))}
            </g>
          ))}
          <path className="nf-stem" d={`M${CX} ${TOP + 64} V${PILL.zones.y} M${CX} ${PILL.zones.y + PILL_H} V${PILL.circles.y} M${CX} ${PILL.circles.y + PILL_H} V${PILL.sections.y}`} />

          {/* section dots, coloured by DISCOM, in two rows */}
          <g className={`nf-dots ${dim('sections')}`}>
            {owners.map((d, i) => (
              <circle key={i} cx={dotX[Math.floor(i / 2)]} cy={i % 2 ? 440 : 421} r="5.5" fill={colorOf[d]}
                className={discom && discom !== d ? 'off' : ''} />
            ))}
          </g>

          {/* pills */}
          {['zones', 'circles', 'sections'].map((k, i) => {
            const { y, w } = PILL[k], x = CX - w / 2
            return (
              <g key={k} className={`nf-pill ${dim(k)} ${level === k ? 'on' : ''}`} style={{ '--c': KPI_COLORS[k], '--i': i + 1 }} tabIndex={0} {...hover(k)}>
                <rect x={x} y={y} width={w} height={PILL_H} rx={PILL_H / 2} className="nf-pill-box" />
                <rect x={x} y={y} width={w} height={PILL_H} rx={PILL_H / 2} fill={`url(#nfPill-${k})`} />
                <circle cx={x + 34} cy={y + 32} r="23" fill={`url(#nfIc-${k})`} className="nf-pill-ic" />
                <g transform={`translate(${x + 23} ${y + 21}) scale(1.1)`} className="nf-pill-glyph">{ICONS[LEVELS[i + 1].icon]}</g>
                <text x={x + 68} y={y + 26} className="nf-pill-label">{LEVELS[i + 1].label.toUpperCase()}</text>
                <text x={x + 68} y={y + 52} className="nf-pill-value">{formatNumber(counts[k])}</text>
                <rect x={x + w - 70} y={y + 20} width="52" height="24" rx="12" className="nf-pill-chip" />
                <text x={x + w - 44} y={y + 36.5} className="nf-pill-tag" textAnchor="middle">Total</text>
              </g>
            )
          })}

          {/* DISCOM bubble: glow, pulse ripple, turning dashed ring, gradient ring, glassy face */}
          <g className={`nf-top ${level === 'discom' ? 'on' : ''}`} tabIndex={0} {...hover('discom')}>
            <circle cx={CX} cy={TOP} r="92" fill="url(#nfGlow)" />
            <circle cx={CX} cy={TOP} r="66" className="nf-ripple" />
            <circle cx={CX} cy={TOP} r="74" className="nf-spin" />
            <circle cx={CX} cy={TOP} r="66" fill="none" stroke="url(#nfRing)" strokeWidth="4" />
            <circle cx={CX} cy={TOP} r="61" fill="url(#nfFace)" className="nf-top-face" />
            <ellipse cx={CX - 14} cy={TOP - 34} rx="30" ry="12" fill="#fff" opacity=".7" />
            <g transform={`translate(${CX - 12} ${TOP - 50}) scale(1.2)`} className="nf-top-glyph">{ICONS.building}</g>
            <text x={CX} y={TOP - 6} textAnchor="middle" className="nf-top-label">DISCOM</text>
            <text x={CX} y={TOP + 26} textAnchor="middle" className="nf-top-value">{formatNumber(counts.discom)}</text>
            <rect x={CX - 24} y={TOP + 34} width="48" height="18" rx="9" className="nf-top-chip" />
            <text x={CX} y={TOP + 47} textAnchor="middle" className="nf-top-tag">Total</text>
          </g>
        </svg>
      </div>

      {/* right: people, and DISCOM legend that drives the dots */}
      <aside className="nf-side">
        <dl className="nf-people">
          <div>
            <dt>{ICONS.consumers}Total consumers</dt>
            <dd>{formatNumber(people.consumers)}</dd>
          </div>
          <div>
            <dt>{ICONS.active}Active members</dt>
            <dd>{formatNumber(people.active)}{people.active != null && <small>{activeShare.toFixed(1)}%</small>}</dd>
            <span className="nf-meter"><i style={{ width: `${activeShare}%` }} /></span>
          </div>
        </dl>
        <ul className="nf-legend" aria-label="DISCOMs">
          {network.map((d) => (
            <li key={d.discom} style={{ '--c': d.color }} className={discom === d.discom ? 'on' : ''}
              tabIndex={0} onMouseEnter={() => setDiscom(d.discom)} onMouseLeave={() => setDiscom(null)} onFocus={() => setDiscom(d.discom)} onBlur={() => setDiscom(null)}>
              <i />{d.discom}<span>{formatNumber(d.sections)}</span>
            </li>
          ))}
        </ul>
        <p className="nf-note">
          {focus ? <><b style={{ color: focus.color }}>{focus.discom}</b>: {focus.zones ? `${focus.zones} zones · ` : ''}{focus.circles} circles · {formatNumber(focus.sections)} sections</>
            : 'Hover a DISCOM to see its sections'}
        </p>
      </aside>
    </section>
  )
}
