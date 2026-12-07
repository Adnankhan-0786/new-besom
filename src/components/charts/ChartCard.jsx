import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import './charts.css'

// Card that holds one chart: title, legend, optional controls, and a table view of the same numbers.
// legend: [{ label, color, shape: 'line' | 'box' }]  table: { columns: [], rows: [[]] }
// icon / badge (optional): a small icon before the title and a short highlight after it.
export default function ChartCard({ icon, badge, title, subtitle, legend, actions, table, className = '', children }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className={`card chart-card ${className}`} aria-label={title}>
      <header className="chart-head">
        <div className="chart-title">
          {icon && <span className="chart-icon" aria-hidden="true">{ICONS[icon]}</span>}
          <div>
            <h2>{title}{badge && <span className="chart-badge">{badge}</span>}</h2>
            {subtitle && <p className="chart-sub">{subtitle}</p>}
          </div>
        </div>
        <div className="chart-tools">
          {table && (
            <button type="button" className="ghost-btn" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
              {asTable ? 'Chart' : 'Table'}
            </button>
          )}
        </div>
      </header>
      {actions && <div className="chart-actions">{actions}</div>}
      {legend && legend.length > 1 && !asTable && (
        <ul className="legend">
          {legend.map((l) => (
            <li key={l.label}><i className={l.shape === 'line' ? 'key-line' : 'key-box'} style={{ background: l.color }} />{l.label}</li>
          ))}
        </ul>
      )}
      {asTable ? <DataTable {...table} /> : children}
    </section>
  )
}

function DataTable({ columns, rows }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{columns.map((c, i) => <th key={c} className={i ? 'num' : ''}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={j ? 'num' : ''}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
