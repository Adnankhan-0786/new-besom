import { useEffect, useRef, useState } from 'react'
import { getHierarchy, getLoadAnalysis } from '@/api/area.js'
import { APP_NAME } from '@/config/app.js'
import { LOAD_COLORS, STATUS_COLORS } from '@/config/chartColors.js'
import { ICONS } from '@/components/icons/Icons.jsx'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.jsx'
import AreaSearch from '@/components/AreaSearch/AreaSearch.jsx'
import { getLoadSnapshot } from '@/api/snapshot.js'
import StatRibbon from '@/components/area/StatRibbon.jsx'
import AreaTable from '@/components/area/AreaTable.jsx'
import ChartCard from '@/components/charts/ChartCard.jsx'
import BarList from '@/components/charts/BarList.jsx'
import { formatCompact, formatNumber } from '@/utils/format.js'
import MetersVsUse from './components/MetersVsUse/MetersVsUse.jsx'
import AvgSplit from './components/AvgSplit/AvgSplit.jsx'
import '@/components/area/area.css'

// Load utilisation: for one date, the meters and the total consumption of every subdivision
// (the Datvis load utilisation query, backend/queries/load.py). Compared with the day before.
const longDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const areaName = (f) => f.subdivision || f.division || f.circle || 'All circles'
const pctChange = (now, before) => {
  if (before == null || !before) return null
  const p = ((now - before) / before) * 100
  return { text: `${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p).toFixed(1)}%`, tone: p > 0.05 ? 'up' : p < -0.05 ? 'down' : 'same' }
}
const perMeter = (v) => formatNumber(Math.round(v))

export default function LoadPage() {
  const [hierarchy, setHierarchy] = useState(null)
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [run, setRun] = useState(0)
  const latest = useRef(0)
  const resultBox = useRef(null)

  const [artData, setArtData] = useState(null) // figures for the drawing at the top; it stays decoration if they fail
  useEffect(() => { getHierarchy().then(setHierarchy).catch((e) => setNotice({ kind: 'error', message: e.message })) }, [])
  useEffect(() => { getLoadSnapshot().then(setArtData).catch(() => {}) }, [])

  const analyse = async (query) => {
    const id = ++latest.current
    setBusy(true)
    let result = null, problem = null
    try {
      result = await getLoadAnalysis(query, hierarchy)
      if (!result) problem = { kind: 'missing', query }
    } catch (e) {
      problem = { kind: 'error', message: e.message }
    }
    if (id !== latest.current) return
    setData(result); setNotice(problem); setRun(id); setBusy(false)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('lite')
    requestAnimationFrame(() => resultBox.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })) // the result fills the screen; the slim search bar stays just above it
  }

  const colors = { '--fail': STATUS_COLORS.critical, '--ok': STATUS_COLORS.good, '--warn': STATUS_COLORS.warning }
  return (
    <div className="area-page" style={colors}>
      <div className="page-head">
        <Breadcrumb items={[{ label: APP_NAME, href: '#/home' }, { label: 'Load Utilisation' }]} />
      </div>

      <AreaSearch id="load-title" art="load" kicker="Load utilisation analysis" title="Load Utilisation Analysis"
        lead="Comparative analysis of consumer count versus total consumption."
        artData={artData} hierarchy={hierarchy} busy={busy} onAnalyse={analyse} compact={!!data} />

      <div ref={resultBox} className="ar-anchor" />
      {!data && busy && <p className="ar-wait" role="status"><i aria-hidden="true" />Reading load data…</p>}
      {notice && !busy && <Notice key={run} notice={notice} />}
      {data && <Result key={run} data={data} busy={busy} />}
    </div>
  )
}

function Result({ data, busy }) {
  const s = data.summary
  const rows = data.subdivisions
  const many = rows.length > 2 // with one or two subdivisions the comparison charts say nothing new
  const share = data.groups.length > 1
  return (
    <div className={`ar ${busy ? 'busy' : ''}`} aria-busy={busy}>
      <Scope data={data} />
      <StatRibbon label="Load figures" items={[
        { key: 'cons', icon: 'power', color: LOAD_COLORS.cons, label: 'Total consumption', value: s.cons, format: formatCompact,
          change: pctChange(s.cons, s.prevCons), note: s.prevCons != null ? `vs ${formatCompact(s.prevCons)} on ${shortDay(data.prevDate)}` : 'No data the day before' },
        { key: 'meters', icon: 'consumers', color: LOAD_COLORS.meters, label: 'Total consumers', value: s.meters, format: formatNumber,
          change: pctChange(s.meters, s.prevMeters), note: `in ${s.subdivisions} of ${s.covered} subdivisions` },
        { key: 'avg', icon: 'gauge', color: LOAD_COLORS.avg, label: 'Avg per consumer', value: Math.round(s.avg), format: formatNumber,
          change: pctChange(s.avg, s.prevAvg), note: 'Total consumption ÷ consumers' },
        { key: 'top', icon: 'trend', color: LOAD_COLORS.top, label: 'Highest consumption', value: s.top.cons, format: formatCompact,
          note: s.top.subdivision },
      ]} />
      <div className="ar-grid">
        {share && <MetersVsUse className="wide" groups={data.groups} level={data.groupBy.name} />}
        {rows.length > 1 && <ChartCard className={share ? '' : 'full'} icon="power" title="Biggest consumers" subtitle={`Top ${Math.min(12, rows.length)} subdivisions by total consumption`}
          table={{ columns: ['Subdivision', 'Circle', 'Consumers', 'Consumption'], rows: rows.slice(0, 12).map((r) => [r.subdivision, r.circle, formatNumber(r.meters), formatNumber(Math.round(r.cons))]) }}>
          <BarList slim format={formatCompact} rows={rows.slice(0, 12).map((r) => ({ label: r.subdivision, value: r.cons, color: r.color, note: `${r.circle} · ${formatNumber(r.meters)} consumers` }))} />
        </ChartCard>}
        {many && <AvgSplit className="full" rows={rows} avg={s.avg} />}
        <AreaTable className="full" title="Load records" subtitle={`One row per subdivision, ${longDay(data.date)}`} sortKey="cons" rows={rows}
          columns={[
            { key: 'subdivision', label: 'Subdivision', value: (r) => r.subdivision, render: (r) => <span className="at-sub">{r.subdivision}</span> },
            { key: 'division', label: 'Division', value: (r) => r.division },
            { key: 'circle', label: 'Circle', value: (r) => r.circle },
            { key: 'meters', label: 'Consumers', num: true, value: (r) => r.meters, render: (r) => formatNumber(r.meters) },
            { key: 'cons', label: 'Consumption', num: true, value: (r) => r.cons,
              render: (r) => <span className="at-bar"><i style={{ width: `${(r.cons / s.top.cons) * 56}px` }} /><b>{formatNumber(Math.round(r.cons))}</b></span> },
            { key: 'avg', label: 'Per consumer', num: true, value: (r) => r.avg, render: (r) => perMeter(r.avg) },
            { key: 'change', label: 'vs day before', num: true, value: (r) => r.change,
              render: (r) => (r.change == null ? '—' : <span className={`at-chg ${r.change > 0.05 ? 'up' : r.change < -0.05 ? 'down' : 'same'}`}>{r.change > 0 ? '▲' : r.change < 0 ? '▼' : '='} {Math.abs(r.change).toFixed(1)}%</span>) },
          ]} />
      </div>
    </div>
  )
}

function Scope({ data }) {
  return (
    <p className="ar-scope">
      <span className="ar-pill">{ICONS.pin}<b>{areaName(data.filters)}</b></span>
      <span className="ar-pill">{ICONS.calendar}<b>{longDay(data.date)}</b><i>vs</i>{shortDay(data.prevDate)}</span>
    </p>
  )
}

function Notice({ notice }) {
  if (notice.kind === 'error') return <p className="card ar-notice" role="alert">{notice.message}<span>Nothing was changed. Try again in a moment.</span></p>
  return (
    <p className="card ar-notice" role="alert">
      No load data for <b>{areaName(notice.query)}</b> on {longDay(notice.query.date)}.
      <span>Try another date or area.</span>
    </p>
  )
}
