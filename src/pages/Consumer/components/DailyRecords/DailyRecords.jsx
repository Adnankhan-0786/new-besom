import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import { formatNumber } from '@/utils/format.js'
import './DailyRecords.css'

const PAGE = 8
const dayName = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })

// The query rows themselves, newest first: the old page's table, with a small bar beside each count.
export default function DailyRecords({ records, className = '' }) {
  const [onlyGap, setOnlyGap] = useState(false)
  const [all, setAll] = useState(false)
  const top = Math.max(1, ...records.map((r) => Math.max(r.failures, r.restorations)))
  const gapCount = records.filter((r) => r.failures > r.restorations).length
  const shown = onlyGap ? records.filter((r) => r.failures > r.restorations) : records
  const rows = all ? shown : shown.slice(0, PAGE)
  const bar = (v, kind) => (
    <span className={`dr-num ${kind}`}><i style={{ width: `${(v / top) * 100}%` }} /><b>{formatNumber(v)}</b></span>
  )

  return (
    <ChartCard className={className} icon="section" title="Daily records" subtitle={`${shown.length} ${shown.length === 1 ? 'day' : 'days'} with events, newest first`}
      actions={
        <div className="dr-filter" role="group" aria-label="Show days">
          <button type="button" aria-pressed={!onlyGap} onClick={() => { setOnlyGap(false); setAll(false) }}>All days<span>{records.length}</span></button>
          <button type="button" className="gap" aria-pressed={onlyGap} onClick={() => { setOnlyGap(true); setAll(false) }}>Fewer restorations<span>{gapCount}</span></button>
        </div>
      }>
      <div className="table-wrap">
        <table className="data-table dr-table">
          <thead><tr><th>Date</th><th>Failures</th><th>Restorations</th><th>Division</th><th>Subdivision</th><th>Meter No.</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.day}-${r.meterNo}`} className={r.failures > r.restorations ? 'short' : ''}>
                <td className="dr-date">{dayName(r.day)}</td>
                <td>{bar(r.failures, 'fail')}</td>
                <td>{bar(r.restorations, 'ok')}</td>
                <td>{r.division || '—'}</td>
                <td>{r.subdivision || '—'}</td>
                <td className="dr-meter">{r.meterNo}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="dr-empty">Every failure in this period had a restoration on the same day.</td></tr>}
          </tbody>
        </table>
      </div>
      {shown.length > PAGE && (
        <button type="button" className="ghost-btn dr-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${shown.length} days`}</button>
      )}
    </ChartCard>
  )
}
