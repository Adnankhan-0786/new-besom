import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import Tooltip, { useTooltip } from '@/components/charts/Tooltip.jsx'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import { formatNumber } from '@/utils/format.js'
import './ChangeBoard.css'

const PAGE = 4
const day = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const changeText = (s) => (s.prev === 0 && s.cnt > 0 ? 'New' : s.cnt === 0 ? 'Cleared' : s.change > 0 ? `+${s.change}` : s.change < 0 ? `−${-s.change}` : 'Same')
const tone = (s) => (s.change > 0 ? 'up-bad' : s.change < 0 ? 'down-good' : 'same')

// Each subdivision: a bar for the chosen date and a hollow dot for the day before, so the change is easy to see.
export default function ChangeBoard({ rows, date, prevDate, className = '' }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const [all, setAll] = useState(false)
  const top = Math.max(1, ...rows.map((r) => Math.max(r.cnt, r.prev)))
  const shown = all ? rows : rows.slice(0, PAGE)
  const up = rows.filter((r) => r.change > 0).length
  const down = rows.filter((r) => r.change < 0).length

  const point = (e, r) => {
    const b = box.current.getBoundingClientRect()
    const t = e.currentTarget.getBoundingClientRect()
    show(t.left + t.width * 0.6 - b.left, t.top + t.height / 2 - b.top, r.subdivision, [
      { color: r.color, value: formatNumber(r.cnt), label: `meters on ${day(date)}` },
      { value: formatNumber(r.prev), label: `on ${day(prevDate)}` },
      { value: `${r.division} › ${r.circle}`, label: '' },
    ])
  }

  return (
    <ChartCard className={`cb-card ${className}`} icon="trend" title="Change since the day before"
      subtitle={`Meters over contract demand in each subdivision: ${up} went up, ${down} came down`}
      table={{ columns: ['Subdivision', 'Division', 'Circle', day(date), day(prevDate), 'Change'], rows: rows.map((r) => [r.subdivision, r.division, r.circle, r.cnt, r.prev, changeText(r)]) }}>
      <ul className="cb-key" aria-hidden="true">
        <li><i className="now" />{day(date)}</li>
        <li><i className="was" />{day(prevDate)} (day before)</li>
      </ul>
      <div className="cb" ref={box} onPointerLeave={hide}>
        {shown.map((r, i) => (
          <div key={`${r.circle}|${r.division}|${r.subdivision}`} className="cb-row" tabIndex={0} style={{ '--c': r.color, '--i': i }}
            aria-label={`${r.subdivision}: ${r.cnt} meters, day before ${r.prev}`}
            onPointerMove={(e) => point(e, r)} onFocus={(e) => point(e, r)} onBlur={hide}>
            <span className="cb-name"><b>{r.subdivision}</b><small>{r.division}</small></span>
            <span className="cb-track">
              <i className="cb-bar" style={{ width: `${(r.cnt / top) * 100}%` }} />
              {r.prev !== r.cnt && (
                <i className={`cb-link ${tone(r)}`} style={{ left: `${(Math.min(r.cnt, r.prev) / top) * 100}%`, width: `${(Math.abs(r.change) / top) * 100}%` }} />
              )}
              <i className="cb-was" style={{ left: `${(r.prev / top) * 100}%` }} />
              <b className="cb-num" style={{ left: `${(r.cnt / top) * 100}%` }}>{r.cnt}</b>
            </span>
            <em className={`cb-chg ${tone(r)}`}>{changeText(r)}</em>
          </div>
        ))}
      </div>
      {rows.length > PAGE && (
        <button type="button" className="ghost-btn cb-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length} subdivisions`}</button>
      )}
      <Tooltip tip={tip} width={width} />
    </ChartCard>
  )
}
