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

const day = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const longDay = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const pct = (part, whole) => (whole ? (part / whole) * 100 : 0)
const BARS = 10 // bars shown before "Show all", so the card keeps its size
// A round gap between the y-axis lines (1, 2 or 5 x a power of ten) giving about four lines over the data.
function niceStep(values) {
  const span = Math.max(Math.max(...values) - Math.min(...values), Math.max(...values) * 0.05, 1)
  const raw = span / 4, p = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)
}

// The four chart cards of the Home page, all from the database (src/api/dashboard.js):
//   net:       { counts, network, zones, zoneLevel }
//   reporting: [{ date, value }] meters that sent a load profile each day; null while it loads, false if it failed
export default function HomeCharts({ net, reporting, discomLevel, setDiscomLevel, zoneLevel, setZoneLevel }) {
  const { network, zones, counts } = net
  const byZone = net.zoneLevel === 'zone'
  const unit = byZone ? 'zone' : 'circle'
  const discomOptions = counts.zones ? ['sections', 'circles', 'zones'] : ['sections', 'circles']
  const zoneOptions = byZone ? ['sections', 'circles'] : ['sections']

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
            {network.length > 1 && <DiscomFilter discoms={network} value={pick} onChange={choose} />}
            {zoneOptions.length > 1 && <LevelSwitch value={level} options={zoneOptions} onChange={setZoneLevel} label="Count by" />}
          </div>
        }
        table={{ columns: [byZone ? 'Zone' : 'Circle', 'DISCOM', 'Circles', 'Sections'], rows: matching.map((z) => [z.zone, z.discom, z.circles, formatNumber(z.sections)]) }}>
        {picked && (
          <dl className="pick-summary" style={{ '--tone': picked.color }}>
            <div><dt>DISCOM</dt><dd>{pick}</dd></div>
            {picked.zones > 0 && <div><dt>Zones</dt><dd>{picked.zones}</dd></div>}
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

      {reporting ? <Reporting days={reporting} /> : (
        <ChartCard className="wide trend-card" icon="trend" title="Meters reporting each day" subtitle="Meters that sent a load profile, last 14 days">
          <p className="chart-foot">{reporting === false ? 'Could not read the load profile. Try again in a moment.' : 'Reading the load profile…'}</p>
        </ChartCard>
      )}
    </div>
  )
}

// Meters that sent a load profile each day, and how yesterday compares with the day before.
function Reporting({ days }) {
  const last = days[days.length - 1]
  const prev = days[days.length - 2]
  const change = last.value - prev.value
  const avg = days.reduce((t, d) => t + d.value, 0) / days.length
  const best = Math.max(...days.map((d) => d.value))
  const missing = Math.max(best - last.value, 0)
  return (
    <>
      <ChartCard className="wide trend-card" icon="trend" title="Meters reporting each day" subtitle={`Meters that sent a load profile, last ${days.length} days`}
        table={{ columns: ['Day', 'Meters reporting'], rows: days.map((d) => [longDay(d.date), formatNumber(d.value)]) }}>
        <dl className="stat-row">
          <div className="stat"><dt>Reporting yesterday</dt><dd>{formatNumber(last.value)}</dd></div>
          <div className="stat"><dt>Change from the day before</dt><dd>{change > 0 ? '+' : change < 0 ? '−' : ''}{formatNumber(Math.abs(change))}</dd></div>
          <div className="stat"><dt>Average per day</dt><dd>{formatNumber(Math.round(avg))}</dd></div>
        </dl>
        <LineChart data={days} color={ACCENT} label="Meters reporting" height={240} step={niceStep(days.map((d) => d.value))} markers area format={formatNumber} formatX={day} />
      </ChartCard>

      <ChartCard title="Meters reporting yesterday" subtitle={`Against the best day of the last ${days.length} (${formatNumber(best)})`}
        table={{ columns: ['Status', 'Meters', 'Share'], rows: [['Sent data', formatNumber(last.value), formatPercent(pct(last.value, best))], ['Missing', formatNumber(missing), formatPercent(pct(missing, best))]] }}>
        <DonutChart total={best || 1}
          parts={[{ label: 'Sent data', value: last.value, color: STATUS_COLORS.good }, { label: 'Missing', value: missing, color: STATUS_COLORS.muted }]}
          format={(v) => `${formatNumber(v)} · ${pct(v, best).toFixed(1)}%`} formatCenter={formatNumber}
          centerValue={formatPercent(pct(last.value, best))} centerLabel="reporting"
          tipRows={(p) => [
            { color: p.color, value: formatNumber(p.value), label: 'meters' },
            { value: formatPercent(pct(p.value, best)), label: 'of the best day' },
          ]} />
      </ChartCard>
    </>
  )
}
