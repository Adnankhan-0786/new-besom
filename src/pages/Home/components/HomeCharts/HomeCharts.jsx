import { useState } from 'react'
import { STATUS_COLORS, ACCENT } from '@/config/chartColors.js'
import { formatNumber, formatPercent } from '@/utils/format.js'
import ChartCard from '@/components/charts/ChartCard.jsx'
import BarList from '@/components/charts/BarList.jsx'
import LineChart from '@/components/charts/LineChart.jsx'
import DonutChart from '@/components/charts/DonutChart.jsx'
import LevelSwitch, { LEVELS } from '@/pages/Home/components/LevelSwitch/LevelSwitch.jsx'
import DiscomFilter from '@/pages/Home/components/DiscomFilter/DiscomFilter.jsx'
import './HomeCharts.css'

const month = (d) => d.toLocaleDateString('en-IN', { month: 'short' })
const monthYear = (d) => d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
// Big counts in lakh (as before), small ones as plain numbers.
const lakh = (v) => (v >= 1e5 ? `${(v / 1e5).toFixed(1)} L` : formatNumber(v))
const pct = (part, whole) => (whole ? (part / whole) * 100 : 0)
const BARS = 12 // bars shown before "Show all", so the card keeps its size
// A round gap between the y-axis lines (1, 2 or 5 x a power of ten) giving about four lines over the data.
function niceStep(values) {
  const span = Math.max(Math.max(...values) - Math.min(...values), Math.max(...values) * 0.05, 1)
  const raw = span / 4, p = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)
}

// The four chart cards of the Home page, all from the database (src/api/dashboard.js):
//   net:       { counts, network, zones, zoneLevel }
//   reporting: { days, seen } meters that sent a load profile; growth: { column, months }
//   (each null while it loads, false if it failed)
export default function HomeCharts({ net, reporting, growth, discomLevel, setDiscomLevel, zoneLevel, setZoneLevel }) {
  const { network, zones, counts } = net
  const byZone = net.zoneLevel === 'zone'
  const unit = byZone ? 'zone' : 'circle'
  const discomOptions = ['sections', 'circles', 'zones']
  const zoneOptions = ['sections', 'circles']

  // Zone chart filter: null = all DISCOMs. Also set by clicking a DISCOM in the donut.
  const [pick, setPick] = useState(null)
  const [all, setAll] = useState(false)
  const level = zoneOptions.includes(zoneLevel) ? zoneLevel : 'sections'
  const matching = (pick ? zones.filter((z) => z.discom === pick) : zones).slice().sort((a, b) => b[level] - a[level])
  const shownZones = all ? matching : matching.slice(0, BARS)
  const picked = pick && network.find((n) => n.discom === pick)
  const dLevel = discomOptions.includes(discomLevel) ? discomLevel : 'sections'
  const discomTotal = network.reduce((t, n) => t + n[dLevel], 0)
  const share = (v) => pct(v, discomTotal)
  const choose = (name) => { setPick(name); setAll(false) }

  return (
    <div className="chart-grid">
      <ChartCard title="DISCOM-wise distribution" subtitle={`Share of all ${LEVELS[dLevel].toLowerCase()} by DISCOM`}
        actions={<LevelSwitch value={dLevel} options={discomOptions} onChange={setDiscomLevel} label="Count by" />}
        table={{ columns: ['DISCOM', 'Zones', 'Circles', 'Sections', 'Consumers'], rows: network.map((n) => [n.discom, n.zones || '—', n.circles, formatNumber(n.sections), formatNumber(n.consumers)]) }}>
        <DonutChart total={discomTotal || 1} size={150}
          parts={network.map((n) => ({ label: n.discom, value: n[dLevel], color: n.color }))}
          format={(v) => `${formatNumber(v)} · ${share(v).toFixed(1)}%`} formatCenter={formatNumber}
          centerValue={formatNumber(discomTotal)} centerLabel={LEVELS[dLevel].toLowerCase()}
          selected={pick} onSelect={(name) => choose(pick === name ? null : name)}
          tipRows={(p) => [
            { color: p.color, value: formatNumber(p.value), label: LEVELS[dLevel].toLowerCase() },
            { value: `${share(p.value).toFixed(1)}%`, label: `of all ${formatNumber(discomTotal)}` },
          ]} />
      </ChartCard>

      <ChartCard className="wide" title={byZone ? 'Zone-wise distribution' : 'Circle-wise distribution'}
        subtitle={pick ? `${LEVELS[level]} in the ${matching.length} ${unit}s of ${pick}` : `${LEVELS[level]} in each of the ${zones.length} ${unit}s, coloured by DISCOM`}
        actions={
          <div className="zone-tools">
            <DiscomFilter value={pick} onChange={choose} />
            <LevelSwitch value={level} options={zoneOptions} onChange={setZoneLevel} label="Count by" />
          </div>
        }
        table={{ columns: [byZone ? 'Zone' : 'Circle', 'DISCOM', 'Circles', 'Sections'], rows: matching.map((z) => [z.zone, z.discom, z.circles, formatNumber(z.sections)]) }}>
        {picked && (
          <dl className="pick-summary" style={{ '--tone': picked.color }}>
            <div><dt>DISCOM</dt><dd>{pick}</dd></div>
            <div><dt>Zones</dt><dd>{picked.zones || '—'}</dd></div>
            <div><dt>Circles</dt><dd>{picked.circles}</dd></div>
            <div><dt>Sections</dt><dd>{formatNumber(picked.sections)}</dd></div>
            <div><dt>Share of sections</dt><dd>{pct(picked.sections, network.reduce((t, n) => t + n.sections, 0)).toFixed(1)}%</dd></div>
          </dl>
        )}
        <BarList key={`${pick || 'all'}|${level}|${all}`} rows={shownZones.map((z) => ({ label: z.zone, value: z[level], color: z.color, note: z.discom }))}
          format={formatNumber} slim={!pick} />
        {matching.length > BARS && (
          <button type="button" className="ghost-btn show-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${matching.length} ${unit}s`}</button>
        )}
      </ChartCard>

      <Growth growth={growth} />
      <Installation reporting={reporting} meters={counts.meters} />
    </div>
  )
}

// Placeholder card while data loads (null) or when it could not be read (false).
function Waiting({ title, subtitle, className, icon, value, failed = 'Could not read the data. Try again in a moment.' }) {
  return (
    <ChartCard className={className} icon={icon} title={title} subtitle={subtitle}>
      <p className="chart-foot">{value === false ? failed : 'Reading the data…'}</p>
    </ChartCard>
  )
}

// Smart meters installed till the end of each month (install-date column of the master table).
function Growth({ growth }) {
  const title = 'Monthly growth trend'
  const sub = 'Smart meters installed, total at month end'
  if (!growth) return <Waiting className="wide trend-card" icon="trend" title={title} subtitle={sub} value={growth} />
  if (!growth.column) {
    return <Waiting className="wide trend-card" icon="trend" title={title} subtitle={sub} value={false}
      failed="KR_CONSUMER_MTR_MASTER has no install-date column, so the monthly growth cannot be counted." />
  }
  const months = growth.months
  const last = months[months.length - 1]
  const first = months[0]
  const steps = months.filter((g) => g.growth != null)
  const avgGrowth = steps.length ? steps.reduce((t, g) => t + g.growth, 0) / steps.length : 0
  return (
    <ChartCard className="wide trend-card" icon="trend" title={title} subtitle={sub}
      badge={`▲ ${avgGrowth.toFixed(1)}% avg / month`}
      table={{ columns: ['Month', 'Total', 'Added', 'Growth'], rows: months.map((g) => [monthYear(g.date), formatNumber(g.value), g.added == null ? '—' : formatNumber(g.added), g.growth == null ? '—' : formatPercent(g.growth)]) }}>
      <dl className="stat-row">
        <div className="stat"><dt>Installed till date</dt><dd>{lakh(last.value)}</dd></div>
        <div className="stat"><dt>Added in {month(last.date)}</dt><dd>{lakh(last.added ?? 0)}{last.growth != null && <small>+{last.growth.toFixed(1)}%</small>}</dd></div>
        <div className="stat"><dt>Average monthly growth</dt><dd>{avgGrowth.toFixed(1)}%</dd></div>
      </dl>
      <LineChart data={months} color={ACCENT} label="Total installed" height={240} step={niceStep(months.map((g) => g.value))} markers area
        format={lakh} formatX={month}
        moreRows={(d) => d.added == null ? [] : [{ value: `+${lakh(d.added)}`, label: 'added' }, { value: `+${(d.growth ?? 0).toFixed(1)}%`, label: 'growth' }]} />
      <p className="chart-foot">Grew from {lakh(first.value)} in {monthYear(first.date)} to {lakh(last.value)} in {monthYear(last.date)}.</p>
    </ChartCard>
  )
}

// All smart meters by the data they sent: yesterday, only earlier in the last 14 days, or not at all.
function Installation({ reporting, meters }) {
  const title = 'Meter installation'
  if (!reporting) return <Waiting title={title} subtitle="Smart meters by data received" value={reporting} />
  const days = reporting.days
  const yest = days[days.length - 1].value
  const seen = Math.max(reporting.seen, yest)
  const parts = [
    { key: 'good', label: 'Sent data yesterday', value: yest },
    { key: 'warning', label: `Sent data in last ${days.length} days`, value: seen - yest },
    { key: 'muted', label: `No data in ${days.length} days`, value: Math.max(meters - seen, 0) },
  ]
  const total = Math.max(meters, seen) || 1
  return (
    <ChartCard title={title} subtitle={`All ${lakh(meters)} smart meters by data received`}
      table={{ columns: ['Status', 'Meters', 'Share'], rows: parts.map((p) => [p.label, formatNumber(p.value), formatPercent(pct(p.value, total))]) }}>
      <DonutChart total={total} parts={parts.map((p) => ({ ...p, color: STATUS_COLORS[p.key] }))}
        format={(v) => `${lakh(v)} · ${pct(v, total).toFixed(1)}%`} formatCenter={lakh}
        centerValue={formatPercent(pct(yest, total))} centerLabel="reporting"
        tipRows={(p) => [
          { color: p.color, value: formatNumber(p.value), label: 'meters' },
          { value: formatPercent(pct(p.value, total)), label: 'of all meters' },
        ]} />
    </ChartCard>
  )
}
