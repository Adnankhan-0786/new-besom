import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import './AreaTable.css'

const PAGE = 8

// The query rows as a table: click a heading to sort, type to find an area, 8 rows then "Show all".
// columns: [{ key, label, num, value: (row) => sortable value, render: (row) => cell }]
export default function AreaTable({ title, subtitle, icon = 'section', columns, rows, sortKey, className = '' }) {
  const [sort, setSort] = useState({ key: sortKey, down: true })
  const [find, setFind] = useState('')
  const [all, setAll] = useState(false)
  const col = columns.find((c) => c.key === sort.key)
  const text = find.trim().toUpperCase()
  const shown = rows
    .filter((r) => !text || `${r.circle} ${r.division} ${r.subdivision}`.includes(text))
    .sort((a, b) => {
      const x = col.value(a), y = col.value(b)
      const d = typeof x === 'string' ? x.localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity)
      return sort.down ? -d : d
    })
  const page = all ? shown : shown.slice(0, PAGE)
  const sortBy = (c) => setSort((s) => ({ key: c.key, down: s.key === c.key ? !s.down : !!c.num }))

  return (
    <ChartCard className={`at ${className}`} icon={icon} title={title} subtitle={subtitle}
      actions={
        <label className="at-find">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input value={find} onChange={(e) => { setFind(e.target.value); setAll(false) }} placeholder="Find a circle, division or subdivision" aria-label="Find an area" />
        </label>
      }>
      <div className="table-wrap">
        <table className="data-table at-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.num ? 'num' : ''} aria-sort={sort.key === c.key ? (sort.down ? 'descending' : 'ascending') : 'none'}>
                  <button type="button" onClick={() => sortBy(c)}>{c.label}<i aria-hidden="true">{sort.key === c.key ? (sort.down ? '↓' : '↑') : '↕'}</i></button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.map((r) => (
              <tr key={`${r.circle}|${r.division}|${r.subdivision}`} style={{ '--c': r.color }}>
                {columns.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.render ? c.render(r) : c.value(r)}</td>)}
              </tr>
            ))}
            {!page.length && <tr><td colSpan={columns.length} className="at-empty">No area matches “{find}”.</td></tr>}
          </tbody>
        </table>
      </div>
      {shown.length > PAGE && (
        <button type="button" className="ghost-btn at-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${shown.length} rows`}</button>
      )}
    </ChartCard>
  )
}
