import { useEffect, useState } from 'react'
import { DISCOM_COLORS, STATUS_COLORS, ACCENT, AREA_COLORS, AREA_OTHER } from '@/config/chartColors.js'
import { getDailyReporting } from '@/api/dashboard.js'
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
  const { growth, network, zones, installation: inst } = charts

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

        <GrowthCard monthly={growth} installed={inst.installed} />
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

const dayMonth = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const dayLong = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long' })

// Smart meters installed, total at each month end (from the installation date). When the database has no
// installation date, the card shows instead how many meters sent readings on each of the last 7 days.
function GrowthCard({ monthly, installed }) {
  const [daily, setDaily] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    if (monthly) return
    let live = true
    getDailyReporting().then((d) => live && setDaily(d)).catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [monthly])

  const data = monthly || daily
  const isDaily = !monthly
  const title = isDaily ? 'Meters sending data' : 'Monthly growth trend'
  const subtitle = isDaily ? 'Smart meters that sent their readings each day, last 7 days' : 'Smart meters installed, total at month end'
  if (!data) {
    return (
      <ChartCard className="wide trend-card" icon="trend" title={title} subtitle={subtitle}>
        {error ? <p className="chart-empty">{error}</p> : <p className="chart-wait" role="status"><i aria-hidden="true" />Reading meter data…</p>}
      </ChartCard>
    )
  }
  const series = data.series
  const last = series.at(-1), first = series[0]
  const rates = series.map((g) => g.growth).filter((v) => v != null)
  const avgGrowth = rates.length ? rates.reduce((t, v) => t + v, 0) / rates.length : null
  const avgDay = series.reduce((t, g) => t + g.value, 0) / series.length
  const step = niceStep(Math.max(...series.map((g) => g.value)) - Math.min(...series.map((g) => g.value)))
  const label = isDaily ? dayMonth : month
  const signed = (v) => `${v >= 0 ? '+' : '−'}${meters(Math.abs(v))}`
  const share = installed ? (last.value / installed) * 100 : null
  return (
    <ChartCard className="wide trend-card" icon="trend" title={title} subtitle={subtitle}
      badge={isDaily ? (share == null ? undefined : `${share.toFixed(1)}% of meters on ${dayMonth(last.date)}`) : (avgGrowth == null ? undefined : `▲ ${avgGrowth.toFixed(1)}% avg / month`)}
      table={{ columns: isDaily ? ['Day', 'Meters sending data', 'Change'] : ['Month', 'Total installed', 'Added', 'Growth'],
        rows: series.map((g) => isDaily
          ? [dayLong(g.date), formatNumber(g.value), g.added == null ? '—' : signed(g.added)]
          : [monthYear(g.date), formatNumber(g.value), g.added == null ? '—' : formatNumber(g.added), pct(g.growth)]) }}>
      <dl className="stat-row">
        {isDaily ? (
          <>
            <div className="stat"><dt>On {dayMonth(last.date)}</dt><dd>{formatNumber(last.value)}{share != null && <small>{share.toFixed(1)}% of all</small>}</dd></div>
            <div className="stat"><dt>From the day before</dt><dd>{last.added == null ? '—' : signed(last.added)}</dd></div>
            <div className="stat"><dt>Average a day</dt><dd>{formatNumber(Math.round(avgDay))}</dd></div>
          </>
        ) : (
          <>
            <div className="stat"><dt>Installed till date</dt><dd>{meters(last.value)}</dd></div>
            <div className="stat"><dt>Added in {month(last.date)}</dt><dd>{meters(last.added ?? 0)}{last.growth != null && <small>+{last.growth.toFixed(1)}%</small>}</dd></div>
            <div className="stat"><dt>Average monthly growth</dt><dd>{pct(avgGrowth)}</dd></div>
          </>
        )}
      </dl>
      <LineChart data={series} color={ACCENT} label={isDaily ? 'Meters sending data' : 'Total installed'} height={240} step={step} markers area
        format={meters} formatX={label}
        moreRows={(d) => d.added == null ? [] : [{ value: signed(d.added), label: isDaily ? 'from the day before' : 'added' }]} />
      <p className="chart-foot">{isDaily
        ? `${formatNumber(first.value)} meters on ${dayMonth(first.date)}, ${formatNumber(last.value)} on ${dayMonth(last.date)}.`
        : `Grew from ${meters(first.value)} in ${monthYear(first.date)} to ${meters(last.value)} in ${monthYear(last.date)}.`}</p>
    </ChartCard>
  )
}

// All meters in the consumer master table. With METER_TARGET in backend/.env: against the target.
// Without it: the meters per circle (the 5 biggest and the rest), and how many consumers have a meter.
function InstallCard({ inst }) {
  const { installed, consumers, circles = [], target } = inst
  if (!target) {
    const top = circles.slice(0, 4) // 4 circles and "Other": the card stays within one screen
    const rest = installed - top.reduce((t, c) => t + c.meters, 0)
    const parts = [
      ...top.map((c, i) => ({ label: c.circle, value: c.meters, color: AREA_COLORS[i % AREA_COLORS.length] })),
      ...(rest > 0 ? [{ label: `Other ${circles.length - top.length} circles`, value: rest, color: AREA_OTHER }] : []),
    ]
    const of = (v) => `${((v / installed) * 100).toFixed(1)}%`
    const cover = consumers ? Math.min((installed / consumers) * 100, 100) : null
    return (
      <ChartCard title="Meter installation" subtitle="Smart meters in the consumer master table, by circle"
        table={{ columns: ['Circle', 'Meters', 'Share'], rows: circles.map((c) => [c.circle, formatNumber(c.meters), of(c.meters)]) }}>
        {cover != null && (
          <div className="inst-cover">
            <span><b>{formatNumber(installed)}</b> meters for <b>{formatNumber(consumers)}</b> consumers</span>
            <i style={{ '--w': `${cover}%` }} />
          </div>
        )}
        {parts.length > 0
          ? <DonutChart total={installed} size={140} parts={parts}
              format={(v) => `${formatNumber(v)} · ${of(v)}`} formatCenter={meters}
              centerValue={meters(installed)} centerLabel="meters"
              tipRows={(p) => [{ color: p.color, value: formatNumber(p.value), label: 'meters' }, { value: of(p.value), label: 'of all meters' }]} />
          : <p className="chart-big">{formatNumber(installed)}<small>meters installed</small></p>}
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
