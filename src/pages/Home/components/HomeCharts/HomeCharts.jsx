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
const lakh = (v) => `${v.toFixed(1)} L`

// The four chart cards of the Home page.
export default function HomeCharts({ charts, discomLevel, setDiscomLevel, zoneLevel, setZoneLevel }) {
  const { growth, network, zones, installation: inst } = charts
  const last = growth[growth.length - 1]
  const first = growth[0]
  const avgGrowth = growth.slice(1).reduce((t, g) => t + g.growth, 0) / (growth.length - 1)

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

        <ChartCard className="wide trend-card" icon="trend" title="Monthly growth trend" subtitle="Smart meters installed, total at month end (lakh)"
          badge={`▲ ${avgGrowth.toFixed(1)}% avg / month`}
          table={{ columns: ['Month', 'Total (lakh)', 'Added (lakh)', 'Growth'], rows: growth.map((g) => [monthYear(g.date), g.value.toFixed(1), g.added ?? '—', g.growth == null ? '—' : formatPercent(g.growth)]) }}>
          <dl className="stat-row">
            <div className="stat"><dt>Installed till date</dt><dd>{lakh(last.value)}</dd></div>
            <div className="stat"><dt>Added in {month(last.date)}</dt><dd>{lakh(last.added)}<small>+{last.growth.toFixed(1)}%</small></dd></div>
            <div className="stat"><dt>Average monthly growth</dt><dd>{avgGrowth.toFixed(1)}%</dd></div>
          </dl>
          <LineChart data={growth} color={ACCENT} label="Total installed" height={240} step={2} markers area
            format={(v) => (v % 1 ? v.toFixed(1) : String(v))} formatX={month}
            moreRows={(d) => d.added == null ? [] : [{ value: `+${d.added.toFixed(1)} L`, label: 'added' }, { value: `+${d.growth.toFixed(1)}%`, label: 'growth' }]} />
          <p className="chart-foot">Grew from {lakh(first.value)} in {monthYear(first.date)} to {lakh(last.value)} in {monthYear(last.date)}.</p>
        </ChartCard>

        <ChartCard title="Meter installation" subtitle={`Smart meters against the target of ${lakh(inst.target)}`}
          table={{ columns: ['Status', 'Meters (lakh)', 'Share of target'], rows: inst.parts.map((p) => [p.label, p.value.toFixed(1), formatPercent((p.value / inst.target) * 100)]) }}>
          <DonutChart total={inst.target} parts={inst.parts.map((p) => ({ ...p, color: STATUS_COLORS[p.key] }))}
            format={(v) => `${lakh(v)} · ${((v / inst.target) * 100).toFixed(1)}%`} formatCenter={lakh}
            centerValue={formatPercent((inst.parts[0].value / inst.target) * 100)} centerLabel="installed"
            tipRows={(p) => [
              { color: p.color, value: lakh(p.value), label: 'meters' },
              { value: formatPercent((p.value / inst.target) * 100), label: 'of target' },
            ]} />
        </ChartCard>

      </div>
    </>
  )
}
