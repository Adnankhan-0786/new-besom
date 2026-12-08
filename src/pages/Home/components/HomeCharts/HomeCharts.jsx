import { useState } from 'react'
import { DISCOM_COLORS, STATUS_COLORS, ACCENT } from '@/config/chartColors.js'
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
// meter counts: in lakh from 1 lakh up, otherwise the plain number
const meters = (v) => (Math.abs(v) >= 1e5 ? `${(v / 1e5).toFixed(1)} L` : formatNumber(v))
const pct = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)

// The four chart cards of the Home page.
export default function HomeCharts({ charts, discomLevel, setDiscomLevel, zoneLevel, setZoneLevel }) {
  const { growth, growthNote, network, zones, installation: inst } = charts

  // Zone chart filter: null = all DISCOMs. Also set by clicking a DISCOM in the donut list.
  const [pick, setPick] = useState(null)
  const shownZones = pick ? zones.filter((z) => z.discom === pick) : zones
  const picked = pick && network.find((n) => n.discom === pick)
  const discomTotal = network.reduce((t, n) => t + n[discomLevel], 0)
  const share = (v) => (v / discomTotal) * 100

  return (
    <>
      <div className="chart-grid">
        <ChartCard title="DISCOM-wise distribution" subtitle={`Share of all ${LEVELS[discomLevel].toLowerCase()} by DISCOM`}
          actions={<LevelSwitch value={discomLevel} options={['sections', 'circles', 'zones']} onChange={setDiscomLevel} label="Count by" />}
          table={{ columns: ['DISCOM', 'Zones', 'Circles', 'Sections'], rows: network.map((n) => [n.discom, n.zones, n.circles, formatNumber(n.sections)]) }}>
          <DonutChart total={discomTotal} size={150}
            parts={network.map((n) => ({ label: n.discom, value: n[discomLevel], color: DISCOM_COLORS[n.discom] }))}
            format={(v) => `${formatNumber(v)} · ${share(v).toFixed(1)}%`} formatCenter={formatNumber}
            centerValue={formatNumber(discomTotal)} centerLabel={LEVELS[discomLevel].toLowerCase()}
            selected={pick} onSelect={(name) => setPick(pick === name ? null : name)}
            tipRows={(p) => [
              { color: p.color, value: formatNumber(p.value), label: LEVELS[discomLevel].toLowerCase() },
              { value: `${share(p.value).toFixed(1)}%`, label: `of all ${formatNumber(discomTotal)}` },
            ]} />
        </ChartCard>

        <ChartCard className="wide" title="Zone-wise distribution"
          subtitle={pick ? `${LEVELS[zoneLevel]} in the ${shownZones.length} ${shownZones.length === 1 ? 'zone' : 'zones'} of ${pick}` : `${LEVELS[zoneLevel]} in each of the ${zones.length} zones, coloured by DISCOM`}
          actions={
            <div className="zone-tools">
              <DiscomFilter value={pick} onChange={setPick} />
              <LevelSwitch value={zoneLevel} options={['sections', 'circles']} onChange={setZoneLevel} label="Count by" />
            </div>
          }
          table={{ columns: ['Zone', 'DISCOM', 'Circles', 'Sections'], rows: shownZones.map((z) => [z.zone, z.discom, z.circles, z.sections]) }}>
          {picked && (
            <dl className="pick-summary" style={{ '--tone': DISCOM_COLORS[pick] }}>
              <div><dt>DISCOM</dt><dd>{pick}</dd></div>
              <div><dt>Zones</dt><dd>{picked.zones}</dd></div>
              <div><dt>Circles</dt><dd>{picked.circles}</dd></div>
              <div><dt>Sections</dt><dd>{formatNumber(picked.sections)}</dd></div>
              <div><dt>Share of sections</dt><dd>{((picked.sections / network.reduce((t, n) => t + n.sections, 0)) * 100).toFixed(1)}%</dd></div>
            </dl>
          )}
          <BarList key={pick || 'all'} rows={shownZones.map((z) => ({ label: z.zone, value: z[zoneLevel], color: DISCOM_COLORS[z.discom], note: z.discom }))}
            format={formatNumber} slim={!pick} />
        </ChartCard>

        <GrowthCard growth={growth} note={growthNote} />
        <InstallCard inst={inst} />

      </div>
    </>
  )
}

// a round gap between the axis lines (1, 2 or 5 times a power of ten) giving about five lines over the range
function niceStep(range) {
  const raw = Math.max(range, 1) / 5
  const mag = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map((k) => k * mag).find((v) => v >= raw)
}

// Smart meters installed, total at each month end, from the installation date in the database.
function GrowthCard({ growth, note }) {
  if (!growth) {
    return (
      <ChartCard className="wide trend-card" icon="trend" title="Monthly growth trend" subtitle="Smart meters installed, total at month end">
        <p className="chart-empty">{note || 'No installation dates in the database for the last 12 months.'}</p>
      </ChartCard>
    )
  }
  const last = growth.at(-1), first = growth[0]
  const rates = growth.map((g) => g.growth).filter((v) => v != null)
  const avgGrowth = rates.length ? rates.reduce((t, v) => t + v, 0) / rates.length : null
  const step = niceStep(last.value - first.value)
  return (
    <ChartCard className="wide trend-card" icon="trend" title="Monthly growth trend" subtitle="Smart meters installed, total at month end"
      badge={avgGrowth == null ? undefined : `▲ ${avgGrowth.toFixed(1)}% avg / month`}
      table={{ columns: ['Month', 'Total installed', 'Added', 'Growth'], rows: growth.map((g) => [monthYear(g.date), formatNumber(g.value), g.added == null ? '—' : formatNumber(g.added), pct(g.growth)]) }}>
      <dl className="stat-row">
        <div className="stat"><dt>Installed till date</dt><dd>{meters(last.value)}</dd></div>
        <div className="stat"><dt>Added in {month(last.date)}</dt><dd>{meters(last.added ?? 0)}{last.growth != null && <small>+{last.growth.toFixed(1)}%</small>}</dd></div>
        <div className="stat"><dt>Average monthly growth</dt><dd>{pct(avgGrowth)}</dd></div>
      </dl>
      <LineChart data={growth} color={ACCENT} label="Total installed" height={240} step={step} markers area
        format={meters} formatX={month}
        moreRows={(d) => d.added == null ? [] : [{ value: `+${meters(d.added)}`, label: 'added' }, { value: d.growth == null ? '—' : `+${d.growth.toFixed(1)}%`, label: 'growth' }]} />
      <p className="chart-foot">Grew from {meters(first.value)} in {monthYear(first.date)} to {meters(last.value)} in {monthYear(last.date)}.</p>
    </ChartCard>
  )
}

// All meters in the consumer master table against the target (METER_TARGET in backend/.env, not in the database).
function InstallCard({ inst }) {
  const { installed, target } = inst
  if (!target) {
    return (
      <ChartCard title="Meter installation" subtitle="Smart meters in the consumer master table">
        <p className="chart-big">{formatNumber(installed)}<small>meters installed</small></p>
        <p className="chart-empty">The installation target is not in the database. Set METER_TARGET in backend/.env to compare against it.</p>
      </ChartCard>
    )
  }
  const parts = [
    { key: 'good', label: 'Installed', value: Math.min(installed, target) },
    { key: 'muted', label: 'Yet to install', value: Math.max(target - installed, 0) },
  ]
  const of = (v) => formatPercent((v / target) * 100)
  return (
    <ChartCard title="Meter installation" subtitle={`Smart meters against the target of ${meters(target)}`}
      table={{ columns: ['Status', 'Meters', 'Share of target'], rows: parts.map((p) => [p.label, formatNumber(p.value), of(p.value)]) }}>
      <DonutChart total={target} parts={parts.map((p) => ({ ...p, color: STATUS_COLORS[p.key] }))}
        format={(v) => `${meters(v)} · ${of(v)}`} formatCenter={meters}
        centerValue={of(installed)} centerLabel="installed"
        tipRows={(p) => [
          { color: p.color, value: formatNumber(p.value), label: 'meters' },
          { value: of(p.value), label: 'of target' },
        ]} />
    </ChartCard>
  )
}
