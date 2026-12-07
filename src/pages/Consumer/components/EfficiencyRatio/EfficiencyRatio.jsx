import ChartCard from '@/components/charts/ChartCard.jsx'
import Tooltip, { useTooltip } from '@/components/charts/Tooltip.jsx'
import { STATUS_COLORS } from '@/config/chartColors.js'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import { formatNumber, formatPercent } from '@/utils/format.js'
import './EfficiencyRatio.css'

// Efficiency ratio (the old page's failures vs restorations), shown as a 3D dial for the
// restoration rate and two 3D columns for the counts. Same numbers, own look.
const CX = 120, CY = 112, R = 88
const polar = (pct, r = R) => {
  const a = Math.PI * (1 - Math.min(Math.max(pct, 0), 100) / 100)
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)]
}
const arc = (p0, p1, r = R) => {
  const [x0, y0] = polar(p0, r), [x1, y1] = polar(p1, r)
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}
// dial zones: below 80% many failures stay unrestored on the day, 95% and above is healthy
const ZONES = [
  { from: 0, to: 80, color: STATUS_COLORS.critical, label: 'Low' },
  { from: 80, to: 95, color: STATUS_COLORS.warning, label: 'Fair' },
  { from: 95, to: 100, color: STATUS_COLORS.good, label: 'Good' },
]

export default function EfficiencyRatio({ summary: s, className = '' }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const total = s.failures + s.restorations
  const share = (v) => (total ? formatPercent((v / total) * 100) : '—')
  const rate = s.restoreRate
  const zone = rate == null ? ZONES[2] : ZONES.find((z) => Math.min(rate, 100) < z.to) || ZONES[2]
  const needle = rate == null ? 100 : Math.min(rate, 100)
  const cols = [
    { key: 'fail', label: 'Failures', value: s.failures, color: STATUS_COLORS.critical },
    { key: 'ok', label: 'Restorations', value: s.restorations, color: STATUS_COLORS.good },
  ]
  const top = Math.max(1, s.failures, s.restorations)

  const point = (e, c) => {
    const b = box.current.getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    show(r.left + r.width / 2 - b.left, r.top - b.top + 10, c.label, [
      { color: c.color, value: formatNumber(c.value), label: c.label.toLowerCase() },
      { value: share(c.value), label: 'of all events' },
    ])
  }

  return (
    <ChartCard className={className} icon="gauge" title="Efficiency ratio" subtitle="Restorations for every failure in this period"
      table={{ columns: ['Event', 'Count', 'Share'], rows: [['Failures', s.failures, share(s.failures)], ['Restorations', s.restorations, share(s.restorations)], ['Restoration rate', rate == null ? '—' : formatPercent(rate, 0), '']] }}>
      <div className="ef" ref={box} onPointerLeave={hide} style={{ '--zone': zone.color }}>
        <div className="ef-dial" role="img" aria-label={`Restoration rate ${rate == null ? 'not applicable, no failures' : `${formatPercent(rate, 0)}, ${zone.label.toLowerCase()}`}`}>
          <svg viewBox="0 0 240 132" aria-hidden="true">
            <defs>
              <radialGradient id="ef-hub" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#9fb0c8" /></radialGradient>
            </defs>
            {/* extruded base under the arc: the 3D depth */}
            {[6, 4, 2].map((d) => <path key={d} d={arc(0, 100)} transform={`translate(0 ${d})`} className="ef-depth" />)}
            {ZONES.map((z) => <path key={z.label} d={arc(z.from + 0.6, z.to - 0.6)} stroke={z.color} className="ef-zone" />)}
            <path d={arc(0, 100, R - 15)} className="ef-inner" />
            {[0, 25, 50, 75, 100].map((t) => {
              const [x0, y0] = polar(t, R - 20), [x1, y1] = polar(t, R - 27), [lx, ly] = polar(t, R - 37)
              return <g key={t}><line x1={x0} y1={y0} x2={x1} y2={y1} className="ef-tick" /><text x={lx} y={ly + 3} className="ef-tick-l">{t}</text></g>
            })}
            <g className="ef-needle" style={{ '--to': `${(needle / 100) * 180 - 90}deg` }}>
              <path d={`M${CX - 5} ${CY} L${CX} ${CY - R + 10} L${CX + 5} ${CY} Z`} />
            </g>
            <circle cx={CX} cy={CY + 2} r="11" className="ef-hub-shadow" />
            <circle cx={CX} cy={CY} r="10" fill="url(#ef-hub)" className="ef-hub" />
          </svg>
          <p className="ef-read">
            <b>{rate == null ? '—' : formatPercent(rate, 0)}</b>
            <span className="ef-badge">{rate == null ? 'No failures' : zone.label}</span>
          </p>
        </div>

        <div className="ef-cols">
          {cols.map((c, i) => (
            <div key={c.key} className={`ef-col ${c.key}`} tabIndex={0} style={{ '--h': `${Math.max(6, (c.value / top) * 100)}%`, '--c': c.color, '--i': i }}
              aria-label={`${c.label}: ${c.value}, ${share(c.value)} of all events`}
              onPointerMove={(e) => point(e, c)} onFocus={(e) => point(e, c)} onBlur={hide}>
              <span className="ef-prism"><i className="front" /><i className="side" /><i className="cap" /></span>
              <b>{formatNumber(c.value)}</b>
              <small>{c.label} · {share(c.value)}</small>
            </div>
          ))}
        </div>
        <Tooltip tip={tip} width={width} />
      </div>
    </ChartCard>
  )
}
