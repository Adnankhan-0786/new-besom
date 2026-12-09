import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import { LOAD_CHART } from '@/config/chartColors.js'
import { formatNumber, formatPercent, formatUse } from '@/utils/format.js'
import './MetersVsUse.css'

// Butterfly chart, read in one look: for each area its share of the consumers (CNT, left) and its share of the
// consumption (TOT_CONS, right). Orange longer than blue = each consumer there uses more than the average.
// Areas are split into two groups, "using more" first, the biggest difference at the top of each,
// and one sentence on top says what the chart shows.
// groups: [{ name, color, meters, cons }]; level: 'Circle' | 'Division' | 'Subdivision'
const pc = (n) => `${Math.abs(n).toFixed(0)}%`
const SHOW = 2 // rows per group before "Show all" (the biggest differences come first; few, so the card fits the first screen)

export default function MetersVsUse({ groups, level, className = '' }) {
  const [all, setAll] = useState(false)
  const meters = groups.reduce((t, g) => t + g.meters, 0)
  const cons = groups.reduce((t, g) => t + g.cons, 0)
  const avg = cons / meters
  const rows = groups.map((g) => {
    const per = g.cons / g.meters
    return { ...g, ms: (g.meters / meters) * 100, cs: (g.cons / cons) * 100, per, diff: (per / avg - 1) * 100 }
  }).sort((a, b) => b.diff - a.diff)
  const top = Math.max(...rows.flatMap((r) => [r.ms, r.cs]))
  const more = rows.filter((r) => r.diff >= 0.5)
  const less = rows.filter((r) => r.diff < 0.5)
  const hi = rows[0], lo = rows[rows.length - 1]
  const lvl = level.toLowerCase()

  const row = (r, i) => (
    <div key={r.name} className={`mv-row ${r.diff >= 0.5 ? 'up' : 'down'}`} tabIndex={0} style={{ '--i': i }}
      title={`${r.name}\n${formatNumber(r.meters)} consumers (${formatPercent(r.ms)} of all)\nUsed ${formatPercent(r.cs)} of the consumption\n${formatUse(r.per)} per consumer, ${pc(r.diff)} ${r.diff >= 0 ? 'more' : 'less'} than the average`}
      aria-label={`${r.name}: ${formatPercent(r.ms)} of the consumers, ${formatPercent(r.cs)} of the consumption, ${pc(r.diff)} ${r.diff >= 0 ? 'more' : 'less'} per consumer than the average`}>
      <span className="mv-name"><i style={{ background: r.color }} /><span>{r.name}</span></span>
      <span className="mv-side l"><b>{formatPercent(r.ms)}</b><i style={{ width: `${(r.ms / top) * 82}%` }} /></span>
      <span className="mv-side r"><i style={{ width: `${(r.cs / top) * 82}%` }} /><b>{formatPercent(r.cs)}</b></span>
      <span className="mv-end">
        <em>{Math.abs(r.diff) < 0.5 ? '= average' : `${r.diff > 0 ? '▲' : '▼'} ${pc(r.diff)} ${r.diff > 0 ? 'more' : 'less'}`}</em>
        <small>{formatUse(r.per)} / consumer</small>
      </span>
    </div>
  )

  return (
    <ChartCard className={`mv-card ${className}`} icon="flow" title="Consumers vs consumption"
      subtitle={`Does each ${lvl} use its fair share? Compare its consumers with its consumption`}
      table={{ columns: [level, 'Consumers', 'Share of consumers', 'Share of consumption', 'Per consumer', 'vs average'],
        rows: rows.map((r) => [r.name, formatNumber(r.meters), formatPercent(r.ms), formatPercent(r.cs), formatUse(r.per), `${r.diff >= 0 ? '+' : '−'}${pc(r.diff)}`]) }}>
      <div className="mv" style={{ '--m': LOAD_CHART.meters, '--c': LOAD_CHART.cons, '--up': LOAD_CHART.above, '--down': LOAD_CHART.below }}>
        {rows.length > 1 && (
          <p className="mv-lead">
            <span className="up"><b>{hi.name}</b> uses the most per consumer: {formatPercent(hi.cs)} of the consumption from only {formatPercent(hi.ms)} of the consumers.</span>
            <span className="down"><b>{lo.name}</b> uses the least: {formatPercent(lo.cs)} of the consumption from {formatPercent(lo.ms)} of the consumers.</span>
          </p>
        )}
        <div className="mv-head" aria-hidden="true">
          <span>{level}</span>
          <span className="l"><i className="k m" />Consumers (share)</span>
          <span className="r"><i className="k c" />Consumption (share)</span>
          <span className="e">Per consumer vs average</span>
        </div>
        {more.length > 0 && <p className="mv-group up">▲ Using more than their share <span>{more.length}</span></p>}
        {(all ? more : more.slice(0, SHOW)).map(row)}
        {less.length > 0 && <p className="mv-group down">▼ Using less than their share <span>{less.length}</span></p>}
        {(all ? less : less.slice(0, SHOW)).map((r, i) => row(r, i + more.length))}
        {Math.max(more.length, less.length) > SHOW && (
          <button type="button" className="ghost-btn show-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length} ${lvl}s`}</button>
        )}
        <p className="mv-foot">
          How to read: <b className="m">blue</b> is the {lvl}'s part of all consumers, <b className="c">orange</b> its part of the total consumption.
          Orange longer than blue means each consumer there uses more than the average of <b>{formatUse(avg)}</b>.
        </p>
      </div>
    </ChartCard>
  )
}
