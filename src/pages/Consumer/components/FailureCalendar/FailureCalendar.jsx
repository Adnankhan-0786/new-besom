import { useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import Tooltip, { useTooltip } from '@/components/charts/Tooltip.jsx'
import { STATUS_COLORS } from '@/config/chartColors.js'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import { formatNumber } from '@/utils/format.js'
import './FailureCalendar.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dayName = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
const WEEKS = 5 // weeks shown before "Show all"
const month = (t) => new Date(t).toLocaleDateString('en-IN', { month: 'short' })

// The period as a calendar. Green: no failure that day; red, darker for more failures.
export default function FailureCalendar({ days, className = '' }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const top = Math.max(1, ...days.map((d) => d.failures))
  const level = (f) => (f ? Math.min(4, Math.ceil((f / top) * 4)) : 0)
  const lead = (new Date(days[0].day).getDay() + 6) % 7 // blank cells before the first day, weeks start on Monday
  const [all, setAll] = useState(false)
  // cells: blanks before the first day, then the days; seven to a row
  const cells = [...Array.from({ length: lead }, () => null), ...days.map((d, i) => ({ d, i }))]
  const rows = Math.ceil(cells.length / 7)
  const hidden = all || rows <= WEEKS ? 0 : (rows - WEEKS) * 7 // older weeks are folded away, the latest stay
  const shown = cells.slice(hidden)
  const steps = [1, 2, 3, 4].map((l) => Math.ceil((l / 4) * top)).filter((v, i, a) => a.indexOf(v) === i)

  const point = (e, d) => {
    const b = box.current.getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    show(r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top, dayName(d.day), [
      { color: STATUS_COLORS.critical, value: formatNumber(d.failures), label: 'failures' },
      { color: STATUS_COLORS.good, value: formatNumber(d.restorations), label: 'restorations' },
    ])
  }

  return (
    <ChartCard className={className} icon="calendar" title="Failure calendar" subtitle="Each square is a day: the darker the red, the more failures"
      table={{ columns: ['Day', 'Failures', 'Restorations'], rows: days.map((d) => [dayName(d.day), d.failures, d.restorations]) }}>
      <div className="fc" ref={box} onPointerLeave={hide}>
        <div className="fc-grid">
          {WEEKDAYS.map((w) => <span key={w} className="fc-head">{w.slice(0, 2)}</span>)}
          {shown.map((c, k) => {
            if (!c) return <span key={`b${k}`} aria-hidden="true" />
            const { d, i } = c
            const date = new Date(d.day).getDate()
            return (
              <span key={d.day} className={`fc-day l${level(d.failures)}`} tabIndex={0} style={{ '--i': k }}
                aria-label={`${dayName(d.day)}: ${d.failures} failures, ${d.restorations} restorations`}
                onPointerMove={(e) => point(e, d)} onFocus={(e) => point(e, d)} onBlur={hide}>
                {(date === 1 || k === 0 || !shown[k - 1]) && <small>{month(d.day)}</small>}
                {date}
              </span>
            )
          })}
        </div>
        <div className="fc-key" aria-hidden="true">
          <span><i className="fc-day l0" />No failure</span>
          <span className="fc-scale">1 {[1, 2, 3, 4].map((l) => <i key={l} className={`fc-day l${l}`} />)} {steps[steps.length - 1]}+</span>
        </div>
        <Tooltip tip={tip} width={width} />
      </div>
      {rows > WEEKS && (
        <button type="button" className="ghost-btn fc-more" onClick={() => { hide(); setAll(!all) }}>
          {all ? 'Show latest weeks' : `Show all ${rows} weeks`}
        </button>
      )}
    </ChartCard>
  )
}
