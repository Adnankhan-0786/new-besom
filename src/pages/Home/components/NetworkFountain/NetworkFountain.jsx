import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { KPI_COLORS } from '@/config/chartColors.js'
import { formatNumber } from '@/utils/format.js'
import './NetworkFountain.css'

// Headline figures as one picture: circles at the top, their divisions, subdivisions and meters
// spreading below like a fountain. Hover a level or a circle to light up its part. All from the database.
//   totals:  { circles, divisions, subdivisions, meters, consumers }
//   circles: [{ name, color, divisions, subdivisions, meters }]
//   active:  consumers whose meter sent data yesterday, or null while it loads / if it failed

const W = 760, H = 452, CX = 380, TOP = 82
const LEVELS = [
  { key: 'circles', label: 'Circles', icon: 'areaCircle' },
  { key: 'divisions', label: 'Divisions', icon: 'officeDivision' },
  { key: 'subdivisions', label: 'Subdivisions', icon: 'officeSub' },
  { key: 'meters', label: 'Meters', icon: 'meter' },
]
// the four level colours (the Home palette, top to bottom)
const COLOR = { circles: KPI_COLORS.discom, divisions: KPI_COLORS.zones, subdivisions: KPI_COLORS.circles, meters: KPI_COLORS.sections }
const PARTS = ['divisions', 'subdivisions', 'meters'] // the three pills under the top bubble
// Pill: top y and width. Fan: starts behind the pill's middle, ends on a wider line below.
const PILL_H = 64
const PILL = { divisions: { y: 166, w: 236 }, subdivisions: { y: 256, w: 252 }, meters: { y: 346, w: 268 } }
const FAN = { divisions: { y: 330, from: 120, to: 640 }, subdivisions: { y: 412, from: 84, to: 676 }, meters: { y: 414, from: 46, to: 714 } }
const MAX_FAN = 36 // lines per fan at most, so a big network stays readable
const DOTS_PER_ROW = 36
const ARC = { cy: 262, rx: 262, ry: 186 } // fading semicircle around the top bubble

const range = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1)))
// Leaves the pill sideways, then bends down to its end point.
const fanPath = (y0, x, y1) => `M${CX} ${y0} C${(CX + (x - CX) * 0.55).toFixed(0)} ${y0} ${x} ${y1 - 46} ${x} ${y1}`
const semi = (rx, ry) => `M${CX - rx} ${ARC.cy} A${rx} ${ry} 0 0 1 ${CX + rx} ${ARC.cy}`

// Split n dots among circles in proportion to their meters (largest remainder).
function dotOwners(circles, n) {
  const total = circles.reduce((t, c) => t + c.meters, 0) || 1
  const raw = circles.map((c) => (c.meters / total) * n)
  const counts = raw.map(Math.floor)
  raw.map((r, i) => [r - counts[i], i]).sort((a, b) => b[0] - a[0])
    .slice(0, n - counts.reduce((t, c) => t + c, 0)).forEach(([, i]) => counts[i]++)
  return circles.flatMap((c, i) => Array(counts[i]).fill(c))
}

// Faint transmission tower drawn behind the fountain.
function Tower({ x, y, s, opacity }) {
  const lv = [0, 16, 32, 52, 72, 96, 124, 150]
  const half = (v) => 4 + v * 0.17
  let d = `M0 0 L${-half(150)} 150 M0 0 L${half(150)} 150 M-34 18 H34 M-26 40 H26 M-34 18 l6 -6 M34 18 l-6 -6`
  lv.slice(1).forEach((v, i) => { const a = lv[i]; d += ` M${-half(a)} ${a} L${half(v)} ${v} M${half(a)} ${a} L${-half(v)} ${v}` })
  return <path d={d} transform={`translate(${x} ${y}) scale(${s})`} className="nf-tower" opacity={opacity} />
}

export default function NetworkFountain({ totals: counts, circles, active }) {
  const [level, setLevel] = useState(null)
  const [circle, setCircle] = useState(null)
  const owners = dotOwners(circles, DOTS_PER_ROW * 2)
  const focus = circle && circles.find((c) => c.name === circle)
  const fanCount = { divisions: Math.min(counts.divisions, MAX_FAN), subdivisions: Math.min(counts.subdivisions, MAX_FAN), meters: DOTS_PER_ROW }
  const dim = (k) => (level && level !== k ? 'dim' : '')
  const hover = (k) => ({ onMouseEnter: () => setLevel(k), onMouseLeave: () => setLevel(null), onFocus: () => setLevel(k), onBlur: () => setLevel(null) })
  const dotX = range(FAN.meters.from, FAN.meters.to, DOTS_PER_ROW)
  const activeShare = active != null && counts.consumers ? (active / counts.consumers) * 100 : null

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
          <li key={l.key} className={`${dim(l.key)} ${level === l.key ? 'on' : ''}`} style={{ '--c': COLOR[l.key], '--i': i }} tabIndex={0} {...hover(l.key)}>
            <span className="nf-ic">{ICONS[l.icon]}</span>
            <span><b>{formatNumber(counts[l.key])}</b>{l.label}</span>
          </li>
        ))}
      </ol>

      {/* centre: the fountain */}
      <div className="nf-stage">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${counts.circles} circles, ${counts.divisions} divisions, ${formatNumber(counts.subdivisions)} subdivisions, ${formatNumber(counts.meters)} meters`}>
          <defs>
            <linearGradient id="nfArc" gradientUnits="userSpaceOnUse" x1="0" y1={ARC.cy - ARC.ry} x2="0" y2={ARC.cy}>
              <stop offset="0" stopColor={COLOR.circles} stopOpacity=".95" />
              <stop offset=".6" stopColor={COLOR.circles} stopOpacity=".4" />
              <stop offset="1" stopColor={COLOR.circles} stopOpacity="0" />
            </linearGradient>
            {[1, 2, 3].map((k) => (
              <linearGradient key={k} id={`nfEcho${k}`} gradientUnits="userSpaceOnUse" x1="0" y1={ARC.cy - ARC.ry - k * 26} x2="0" y2={ARC.cy}>
                <stop offset="0" stopColor={COLOR.circles} stopOpacity={[0, .3, .18, .1][k]} />
                <stop offset="1" stopColor={COLOR.circles} stopOpacity="0" />
              </linearGradient>
            ))}
            <radialGradient id="nfRay" gradientUnits="userSpaceOnUse" cx={CX} cy={TOP} r="250">
              <stop offset=".25" stopColor={COLOR.circles} stopOpacity=".28" />
              <stop offset="1" stopColor={COLOR.circles} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nfFace" cx=".4" cy=".3" r=".8">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".6" stopColor="#eef5ff" />
              <stop offset="1" stopColor="#d4e5fd" />
            </radialGradient>
            <linearGradient id="nfRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#9cc6ff" />
              <stop offset=".5" stopColor={COLOR.circles} />
              <stop offset="1" stopColor="#7dd3c0" />
            </linearGradient>
            <radialGradient id="nfGlow">
              <stop offset=".55" stopColor={COLOR.circles} stopOpacity=".28" />
              <stop offset="1" stopColor={COLOR.circles} stopOpacity="0" />
            </radialGradient>
            {LEVELS.map(({ key }) => (
              <g key={key}>
                <linearGradient id={`nfPill-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="1" stopColor={COLOR[key]} stopOpacity=".14" />
                </linearGradient>
                <linearGradient id={`nfIc-${key}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={COLOR[key]} stopOpacity=".7" />
                  <stop offset="1" stopColor={COLOR[key]} />
                </linearGradient>
              </g>
            ))}
          </defs>

          <Tower x={640} y={-6} s={0.95} opacity={0.5} />
          <Tower x={110} y={20} s={0.55} opacity={0.3} />

          {/* fading semicircle with echoes and short rays around the top bubble */}
          <g className={`nf-halo ${dim('circles')}`}>
            {[3, 2, 1].map((k) => <path key={k} d={semi(ARC.rx + k * 36, ARC.ry + k * 26)} stroke={`url(#nfEcho${k})`} />)}
            {range(0.07, 0.93, 27).map((t, i) => {
              const a = Math.PI * t
              return <path key={i} d={`M${CX} ${TOP + 20} L${(CX - ARC.rx * 0.9 * Math.cos(a)).toFixed(0)} ${(ARC.cy - ARC.ry * 0.9 * Math.sin(a)).toFixed(0)}`} stroke="url(#nfRay)" />
            })}
            <path className="nf-arc" d={semi(ARC.rx, ARC.ry)} stroke="url(#nfArc)" />
          </g>

          {/* fans: each level spreads into its parts */}
          {PARTS.map((k) => (
            <g key={k} className={`nf-fan ${dim(k)}`} stroke={COLOR[k]}>
              {range(FAN[k].from, FAN[k].to, fanCount[k]).map((x, i) => (
                <path key={i} d={fanPath(PILL[k].y + PILL_H / 2, x, FAN[k].y)} />
              ))}
            </g>
          ))}
          <path className="nf-stem" d={`M${CX} ${TOP + 64} V${PILL.divisions.y} M${CX} ${PILL.divisions.y + PILL_H} V${PILL.subdivisions.y} M${CX} ${PILL.subdivisions.y + PILL_H} V${PILL.meters.y}`} />

          {/* meter dots, coloured by circle (in proportion to its meters), in two rows */}
          <g className={`nf-dots ${dim('meters')}`}>
            {owners.map((c, i) => (
              <circle key={i} cx={dotX[Math.floor(i / 2)]} cy={i % 2 ? 440 : 421} r="5.5" fill={c.color}
                className={circle && circle !== c.name ? 'off' : ''} />
            ))}
          </g>

          {/* pills */}
          {PARTS.map((k, i) => {
            const { y, w } = PILL[k], x = CX - w / 2
            return (
              <g key={k} className={`nf-pill ${dim(k)} ${level === k ? 'on' : ''}`} style={{ '--c': COLOR[k], '--i': i + 1 }} tabIndex={0} {...hover(k)}>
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

          {/* circles bubble: glow, pulse ripple, turning dashed ring, gradient ring, glassy face */}
          <g className={`nf-top ${level === 'circles' ? 'on' : ''}`} tabIndex={0} {...hover('circles')}>
            <circle cx={CX} cy={TOP} r="92" fill="url(#nfGlow)" />
            <circle cx={CX} cy={TOP} r="66" className="nf-ripple" />
            <circle cx={CX} cy={TOP} r="74" className="nf-spin" />
            <circle cx={CX} cy={TOP} r="66" fill="none" stroke="url(#nfRing)" strokeWidth="4" />
            <circle cx={CX} cy={TOP} r="61" fill="url(#nfFace)" className="nf-top-face" />
            <ellipse cx={CX - 14} cy={TOP - 34} rx="30" ry="12" fill="#fff" opacity=".7" />
            <g transform={`translate(${CX - 12} ${TOP - 50}) scale(1.2)`} className="nf-top-glyph">{ICONS.areaCircle}</g>
            <text x={CX} y={TOP - 6} textAnchor="middle" className="nf-top-label">CIRCLES</text>
            <text x={CX} y={TOP + 26} textAnchor="middle" className="nf-top-value">{formatNumber(counts.circles)}</text>
            <rect x={CX - 24} y={TOP + 34} width="48" height="18" rx="9" className="nf-top-chip" />
            <text x={CX} y={TOP + 47} textAnchor="middle" className="nf-top-tag">Total</text>
          </g>
        </svg>
      </div>

      {/* right: consumers and active members, and the circle legend that drives the dots */}
      <aside className="nf-side">
        <dl className="nf-people">
          <div>
            <dt>{ICONS.consumers}Total consumers</dt>
            <dd>{formatNumber(counts.consumers)}</dd>
          </div>
          <div title="Consumers whose meter sent a load profile yesterday">
            <dt>{ICONS.active}Active members</dt>
            <dd>{active == null ? '—' : formatNumber(active)}{activeShare != null && <small>{activeShare.toFixed(1)}%</small>}</dd>
            <span className="nf-meter"><i style={{ width: `${activeShare ?? 0}%` }} /></span>
          </div>
        </dl>
        <ul className="nf-legend" aria-label="Circles">
          {circles.map((c) => (
            <li key={c.name} style={{ '--c': c.color }} className={circle === c.name ? 'on' : ''}
              tabIndex={0} onMouseEnter={() => setCircle(c.name)} onMouseLeave={() => setCircle(null)} onFocus={() => setCircle(c.name)} onBlur={() => setCircle(null)}>
              <i />{c.name}<span>{formatNumber(c.meters)}</span>
            </li>
          ))}
        </ul>
        <p className="nf-note">
          {focus ? <><b style={{ color: focus.color }}>{focus.name}</b>: {focus.divisions} divisions · {formatNumber(focus.subdivisions)} subdivisions · {formatNumber(focus.meters)} meters</>
            : 'Hover a circle to see its meters'}
        </p>
      </aside>
    </section>
  )
}
