import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import Tooltip, { useTooltip } from '@/components/charts/Tooltip.jsx'
import { STATUS_COLORS } from '@/config/chartColors.js'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import { formatNumber } from '@/utils/format.js'
import './DailyEvents.css'

const dayLabel = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const dayName = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

const short = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// days added up into Monday-to-Sunday weeks (the first and last week can be part weeks)
const toWeeks = (daily) => {
  const weeks = []
  for (const d of daily) {
    const monday = (new Date(d.day).getDay() + 6) % 7 === 0
    const last = weeks[weeks.length - 1]
    if (!last || monday) weeks.push({ day: d.day, end: d.day, failures: d.failures, restorations: d.restorations })
    else { last.end = d.day; last.failures += d.failures; last.restorations += d.restorations }
  }
  return weeks
}

// a round step (1, 2, 5, 10, 20 …) so the axis reads 0, 2, 4, 6 and not 0, 3, 7
const niceStep = (v) => {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)))
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= v)
}

// Failures and restorations counted per day: a red and a green column for each day, the date centred under the pair.
export default function DailyEvents({ daily: days, className = '' }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const canWeek = days.length > 21
  const [view, setView] = useState(days.length > 31 ? 'week' : 'day')
  const weekly = canWeek && view === 'week'
  const daily = weekly ? toWeeks(days) : days
  const nameOf = (d) => (weekly ? (d.day === d.end ? dayName(d.day) : `${short(d.day)} – ${short(d.end)}`) : dayName(d.day))
  const most = Math.max(1, ...daily.map((d) => Math.max(d.failures, d.restorations)))
  const step = niceStep(most / 3)
  const top = Math.ceil((most * 1.08) / step) * step // a little headroom above the tallest column
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step)
  const every = Math.ceil(daily.length / 8) // at most about 8 date labels
  const values = daily.length <= 14 // few days: the count is written on each column

  const point = (e, d) => {
    const b = box.current.getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    show(r.left + r.width / 2 - b.left, Math.min(e.clientY || r.top + r.height / 2, r.bottom - 10) - b.top, weekly ? `Week ${nameOf(d)}` : nameOf(d), [
      { color: STATUS_COLORS.critical, value: formatNumber(d.failures), label: 'failures' },
      { color: STATUS_COLORS.good, value: formatNumber(d.restorations), label: 'restorations' },
    ])
  }

  return (
    <ChartCard className={className} icon="calendar" title={weekly ? 'Failures and restorations per week' : 'Failures and restorations per day'}
      subtitle={weekly ? 'Each week added up, Monday to Sunday' : 'How many times supply was lost and came back each day'}
      legend={[{ label: 'Failures', color: STATUS_COLORS.critical }, { label: 'Restorations', color: STATUS_COLORS.good }]}
      actions={canWeek && (
        <div className="de-view" role="group" aria-label="Show">
          <button type="button" aria-pressed={!weekly} onClick={() => { hide(); setView('day') }}>Daily</button>
          <button type="button" aria-pressed={weekly} onClick={() => { hide(); setView('week') }}>Weekly</button>
        </div>
      )}
      table={{ columns: [weekly ? 'Week' : 'Day', 'Failures', 'Restorations'], rows: daily.map((d) => [nameOf(d), d.failures, d.restorations]) }}>
      <div className={`de ${values ? 'values' : ''}`} ref={box} onPointerLeave={hide}>
        <div className="de-plot">
          <div className="de-grid" aria-hidden="true">
            {ticks.map((v) => <span key={v} className={v ? '' : 'base'} style={{ bottom: `${(v / top) * 100}%` }}><b>{v}</b></span>)}
          </div>
          <div className="de-days">
            {daily.map((d, i) => (
              <span key={d.day} className={`de-day ${d.failures || d.restorations ? '' : 'none'}`} tabIndex={0}
                aria-label={`${nameOf(d)}: ${d.failures} failures, ${d.restorations} restorations`}
                onPointerMove={(e) => point(e, d)} onFocus={(e) => point(e, d)} onBlur={hide}>
                <span className="de-pair">
                  <i className="de-fail" style={{ height: `${(d.failures / top) * 100}%`, '--i': i }}>{values && d.failures > 0 && <em>{d.failures}</em>}</i>
                  <i className="de-ok" style={{ height: `${(d.restorations / top) * 100}%`, '--i': i }}>{values && d.restorations > 0 && <em>{d.restorations}</em>}</i>
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="de-axis" aria-hidden="true">
          {daily.map((d, i) => <span key={d.day}>{i % every === 0 && <b>{dayLabel(d.day)}</b>}</span>)}
        </div>
        <Tooltip tip={tip} width={width} />
      </div>
    </ChartCard>
  )
}
