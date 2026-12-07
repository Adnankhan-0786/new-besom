import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import { LOAD_CHART } from '@/config/chartColors.js'
import { formatNumber } from '@/utils/format.js'
import './AvgSplit.css'

const SHOW = 5 // rows per side before "Show all"

// Use per meter against the average, split in two: the subdivisions above the average (highest first)
// and those below it (lowest first). The bar is how far each one is from the average.
// rows: subdivisions [{ subdivision, division, circle, color, meters, avg }]; avg: the overall use per meter
export default function AvgSplit({ rows, avg, className = '' }) {
  const [all, setAll] = useState(false)
  const list = rows.map((r) => ({ ...r, diff: (r.avg / avg - 1) * 100 }))
  const above = list.filter((r) => r.diff > 0).sort((a, b) => b.diff - a.diff)
  const below = list.filter((r) => r.diff <= 0).sort((a, b) => a.diff - b.diff)
  const far = Math.max(...list.map((r) => Math.abs(r.diff)), 1)
  const more = Math.max(above.length, below.length) > SHOW

  const side = (title, items, tone) => (
    <div className={`av-side ${tone}`}>
      <p className="av-title"><b>{items.length}</b> {title}</p>
      {items.length === 0 && <p className="av-none">None</p>}
      <ol>
        {(all ? items : items.slice(0, SHOW)).map((r, i) => (
          <li key={r.subdivision} tabIndex={0} style={{ '--i': i }}
            title={`${r.subdivision} · ${r.division} · ${r.circle}\n${formatNumber(Math.round(r.avg))} per consumer · ${formatNumber(r.meters)} consumers`}
            aria-label={`${r.subdivision}, ${formatNumber(Math.round(r.avg))} per consumer, ${Math.abs(r.diff).toFixed(0)}% ${tone === 'up' ? 'above' : 'below'} average`}>
            <span className="av-name"><i style={{ background: r.color }} /><span>{r.subdivision}</span></span>
            <span className="av-bar"><i style={{ width: `${(Math.abs(r.diff) / far) * 100}%` }} /></span>
            <span className="av-pct">{tone === 'up' ? '+' : '−'}{Math.abs(r.diff).toFixed(0)}%</span>
            <span className="av-val">{formatNumber(Math.round(r.avg))}</span>
          </li>
        ))}
      </ol>
    </div>
  )

  return (
    <ChartCard className={`av-card ${className}`} icon="gauge" title="Consumption per consumer vs the average"
      subtitle={`Average ${formatNumber(Math.round(avg))} per consumer. The bar shows how far each subdivision is from it`}
      table={{ columns: ['Subdivision', 'Circle', 'Per consumer', 'vs average'],
        rows: [...above, ...below.slice().reverse()].map((r) => [r.subdivision, r.circle, formatNumber(Math.round(r.avg)), `${r.diff > 0 ? '+' : '−'}${Math.abs(r.diff).toFixed(0)}%`]) }}>
      <div className="av" style={{ '--up': LOAD_CHART.above, '--down': LOAD_CHART.below }}>
        {side('above the average', above, 'up')}
        {side('below the average', below, 'down')}
      </div>
      {more && <button type="button" className="ghost-btn av-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
    </ChartCard>
  )
}
