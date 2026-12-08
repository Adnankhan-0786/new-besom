import { useState } from 'react'
import { STATUS_COLORS, ACCENT } from '@/config/chartColors.js'
import { formatNumber, formatPercent } from '@/utils/format.js'
import ChartCard from '@/components/charts/ChartCard.jsx'
import BarList from '@/components/charts/BarList.jsx'
import LineChart from '@/components/charts/LineChart.jsx'
import DonutChart from '@/components/charts/DonutChart.jsx'
import LevelSwitch, { LEVELS } from '@/pages/Home/components/LevelSwitch/LevelSwitch.jsx'
import CircleFilter from '@/pages/Home/components/CircleFilter/CircleFilter.jsx'
import './HomeCharts.css'

const day = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const longDay = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const pct = (part, whole) => (whole ? (part / whole) * 100 : 0)

// The four chart cards of the Home page, all from the database:
//   network:   { totals, circles, divisions } (src/api/dashboard.js getHomeNetwork)
//   reporting: [{ date, value }] meters that sent a load profile each day; null while it loads, false if it failed
export default function HomeCharts({ network, reporting }) {
  const { totals, circles, divisions } = network
  const [circleLevel, setCircleLevel] = useState('meters')
  const [divisionLevel, setDivisionLevel] = useState('meters')
  // Division chart filter: null = all circles. Also set by clicking a circle in the donut.
  const [pick, setPick] = useState(null)
  const shown = (pick ? divisions.filter((d) => d.circle === pick) : divisions).slice().sort((a, b) => b[divisionLevel] - a[divisionLevel])
  const picked = pick && circles.find((c) => c.name === pick)
  const circleTotal = circles.reduce((t, c) => t + c[circleLevel], 0)
  const share = (v) => pct(v, circleTotal)

  return (
    <div className="chart-grid">
      <ChartCard title="Circle-wise distribution" subtitle={`Share of all ${LEVELS[circleLevel].toLowerCase()} by circle`}
        actions={<LevelSwitch value={circleLevel} options={['meters', 'subdivisions', 'divisions']} onChange={setCircleLevel} label="Count by" />}
        table={{ columns: ['Circle', 'Divisions', 'Subdivisions', 'Consumers', 'Meters'], rows: circles.map((c) => [c.name, c.divisions, formatNumber(c.subdivisions), formatNumber(c.consumers), formatNumber(c.meters)]) }}>
        <DonutChart total={circleTotal} size={150}
          parts={circles.map((c) => ({ label: c.name, value: c[circleLevel], color: c.color }))}
          format={(v) => `${formatNumber(v)} · ${share(v).toFixed(1)}%`} formatCenter={formatNumber}
          centerValue={formatNumber(circleTotal)} centerLabel={LEVELS[circleLevel].toLowerCase()}
          selected={pick} onSelect={(name) => setPick(pick === name ? null : name)}
          tipRows={(p) => [
            { color: p.color, value: formatNumber(p.value), label: LEVELS[circleLevel].toLowerCase() },
            { value: `${share(p.value).toFixed(1)}%`, label: `of all ${formatNumber(circleTotal)}` },
          ]} />
      </ChartCard>

      <ChartCard className="wide" title="Division-wise distribution"
        subtitle={pick ? `${LEVELS[divisionLevel]} in the ${shown.length} ${shown.length === 1 ? 'division' : 'divisions'} of ${pick}` : `${LEVELS[divisionLevel]} in each of the ${divisions.length} divisions, coloured by circle`}
        actions={
          <div className="zone-tools">
            <CircleFilter circles={circles} value={pick} onChange={setPick} />
            <LevelSwitch value={divisionLevel} options={['meters', 'subdivisions']} onChange={setDivisionLevel} label="Count by" />
          </div>
        }
        table={{ columns: ['Division', 'Circle', 'Subdivisions', 'Consumers', 'Meters'], rows: shown.map((d) => [d.name, d.circle, d.subdivisions, formatNumber(d.consumers), formatNumber(d.meters)]) }}>
        {picked && (
          <dl className="pick-summary" style={{ '--tone': picked.color }}>
            <div><dt>Circle</dt><dd>{pick}</dd></div>
            <div><dt>Divisions</dt><dd>{picked.divisions}</dd></div>
            <div><dt>Subdivisions</dt><dd>{formatNumber(picked.subdivisions)}</dd></div>
            <div><dt>Meters</dt><dd>{formatNumber(picked.meters)}</dd></div>
            <div><dt>Share of meters</dt><dd>{pct(picked.meters, totals.meters).toFixed(1)}%</dd></div>
          </dl>
        )}
        <BarList key={`${pick || 'all'}|${divisionLevel}`} rows={shown.map((d) => ({ label: d.name, value: d[divisionLevel], color: d.color, note: d.circle }))}
          format={formatNumber} slim={!pick} columns={!pick && shown.length > 14 ? 2 : 1} />
      </ChartCard>

      {reporting ? <Reporting days={reporting} meters={totals.meters} /> : (
        <ChartCard className="wide trend-card" icon="trend" title="Meters reporting each day" subtitle="Meters that sent a load profile, last 14 days">
          <p className="chart-foot">{reporting === false ? 'Could not read the load profile. Try again in a moment.' : 'Reading the load profile…'}</p>
        </ChartCard>
      )}
    </div>
  )
}

// Meters that sent a load profile each day, and yesterday's share of all meters.
function Reporting({ days, meters }) {
  const last = days[days.length - 1]
  const prev = days[days.length - 2]
  const change = last.value - prev.value
  const avg = days.reduce((t, d) => t + d.value, 0) / days.length
  const silent = Math.max(meters - last.value, 0)
  const lastShare = pct(last.value, meters)
  return (
    <>
      <ChartCard className="wide trend-card" icon="trend" title="Meters reporting each day" subtitle={`Meters that sent a load profile, last ${days.length} days`}
        badge={`${lastShare.toFixed(1)}% of meters yesterday`}
        table={{ columns: ['Day', 'Meters reporting', 'Share of all meters'], rows: days.map((d) => [longDay(d.date), formatNumber(d.value), formatPercent(pct(d.value, meters))]) }}>
        <dl className="stat-row">
          <div className="stat"><dt>Reporting yesterday</dt><dd>{formatNumber(last.value)}</dd></div>
          <div className="stat"><dt>Change from the day before</dt><dd>{change > 0 ? '+' : change < 0 ? '−' : ''}{formatNumber(Math.abs(change))}</dd></div>
          <div className="stat"><dt>Average per day</dt><dd>{formatNumber(Math.round(avg))}</dd></div>
        </dl>
        <LineChart data={days} color={ACCENT} label="Meters reporting" height={240} step={2} markers area
          format={formatNumber} formatX={day}
          moreRows={(d) => [{ value: formatPercent(pct(d.value, meters)), label: 'of all meters' }]} />
      </ChartCard>

      <ChartCard title="Meters reporting yesterday" subtitle={`Of all ${formatNumber(meters)} meters, ${longDay(last.date)}`}
        table={{ columns: ['Status', 'Meters', 'Share'], rows: [['Sent data', formatNumber(last.value), formatPercent(lastShare)], ['No data', formatNumber(silent), formatPercent(pct(silent, meters))]] }}>
        <DonutChart total={meters || 1}
          parts={[{ label: 'Sent data', value: last.value, color: STATUS_COLORS.good }, { label: 'No data', value: silent, color: STATUS_COLORS.muted }]}
          format={(v) => `${formatNumber(v)} · ${pct(v, meters).toFixed(1)}%`} formatCenter={formatNumber}
          centerValue={formatPercent(lastShare)} centerLabel="reporting"
          tipRows={(p) => [
            { color: p.color, value: formatNumber(p.value), label: 'meters' },
            { value: formatPercent(pct(p.value, meters)), label: 'of all meters' },
          ]} />
      </ChartCard>
    </>
  )
}
