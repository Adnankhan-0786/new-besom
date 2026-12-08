import { useEffect, useRef, useState } from 'react'
import { getDemandAnalysis, getHierarchy } from '@/api/area.js'
import { APP_NAME } from '@/config/app.js'
import { DEMAND_COLORS, STATUS_COLORS } from '@/config/chartColors.js'
import { ICONS } from '@/components/icons/Icons.jsx'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.jsx'
import AreaSearch from '@/components/AreaSearch/AreaSearch.jsx'
import { getDemandTrend } from '@/api/snapshot.js'
import StatRibbon from '@/components/area/StatRibbon.jsx'
import AreaTable from '@/components/area/AreaTable.jsx'
import { formatNumber } from '@/utils/format.js'
import ChangeBoard from './components/ChangeBoard/ChangeBoard.jsx'
import AreaDrill from './components/AreaDrill/AreaDrill.jsx'
import '@/components/area/area.css'

// Daily demand: for one date, how many meters in each subdivision went above their contract demand
// (the Datvis daily demand query, backend/queries/demand.py). Compared with the day before.
const longDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const areaName = (f) => f.subdivision || f.division || f.circle || 'All circles'
const signed = (n) => (n > 0 ? `▲ ${formatNumber(n)}` : n < 0 ? `▼ ${formatNumber(-n)}` : '= same')

export default function DemandPage() {
  const [hierarchy, setHierarchy] = useState(null)
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [run, setRun] = useState(0)
  const latest = useRef(0)
  const resultBox = useRef(null)

  const [artData, setArtData] = useState(null) // figures for the drawing at the top; it stays decoration if they fail
  useEffect(() => { getHierarchy().then(setHierarchy).catch((e) => setNotice({ kind: 'error', message: e.message })) }, [])
  useEffect(() => { getDemandTrend().then(setArtData).catch(() => {}) }, [])

  const analyse = async (query) => {
    const id = ++latest.current
    setBusy(true)
    let result = null, problem = null
    try {
      result = await getDemandAnalysis(query, hierarchy)
      if (!result.summary.total) { problem = { kind: 'clear', result }; result = null }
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
        <Breadcrumb items={[{ label: APP_NAME, href: '#/home' }, { label: 'Daily Demand' }]} />
      </div>

      <AreaSearch id="demand-title" art="demand" kicker="Daily demand analysis" title="Daily Demand Analysis"
        lead="Monitor load violations and contract demand exceedance."
        artData={artData} hierarchy={hierarchy} busy={busy} onAnalyse={analyse} compact={!!data} />

      <div ref={resultBox} className="ar-anchor" />
      {!data && busy && <p className="ar-wait" role="status"><i aria-hidden="true" />Reading meter demand…</p>}
      {notice && !busy && <Notice key={run} notice={notice} />}
      {data && <Result key={run} data={data} busy={busy} />}
    </div>
  )
}

function Result({ data, busy }) {
  const s = data.summary
  const rows = data.subdivisions
  return (
    <div className={`ar ${busy ? 'busy' : ''}`} aria-busy={busy}>
      <Scope data={data} />
      <StatRibbon label="Demand figures" items={[
        { key: 'total', icon: 'demand', color: DEMAND_COLORS.total, label: 'Over contract demand', value: s.total, format: formatNumber, unit: s.total === 1 ? 'meter' : 'meters',
          change: { text: signed(s.total - s.prevTotal), tone: s.total > s.prevTotal ? 'up-bad' : s.total < s.prevTotal ? 'down-good' : 'same' }, note: `vs ${formatNumber(s.prevTotal)} on ${shortDay(data.prevDate)}` },
        { key: 'areas', icon: 'pin', color: DEMAND_COLORS.areas, label: 'Subdivisions affected', value: s.subdivisions, format: formatNumber, unit: `of ${s.covered}`,
          note: `${s.divisions} ${s.divisions === 1 ? 'division' : 'divisions'} · ${s.circles} ${s.circles === 1 ? 'circle' : 'circles'}` },
        { key: 'divisions', icon: 'spark', color: DEMAND_COLORS.divisions, label: 'Newly over the limit', value: s.fresh, format: formatNumber, unit: s.fresh === 1 ? 'subdivision' : 'subdivisions',
          note: s.cleared ? `${s.cleared} came back under` : 'Not over the day before' },
        { key: 'top', icon: 'trend', color: DEMAND_COLORS.top, label: 'Most meters over', value: s.top.cnt, format: formatNumber, unit: s.top.cnt === 1 ? 'meter' : 'meters',
          note: s.top.subdivision },
      ]} />
      <div className="ar-grid">
        <AreaDrill tree={data.tree} levels={data.groupBy.names} />
        <ChangeBoard className="wide" rows={rows} date={data.date} prevDate={data.prevDate} />
        <AreaTable className="full" title="Demand records" subtitle={`One row per subdivision, ${longDay(data.date)} and the day before`} sortKey="cnt" rows={rows}
          columns={[
            { key: 'subdivision', label: 'Subdivision', value: (r) => r.subdivision, render: (r) => <span className="at-sub">{r.subdivision}</span> },
            { key: 'division', label: 'Division', value: (r) => r.division },
            { key: 'circle', label: 'Circle', value: (r) => r.circle },
            { key: 'cnt', label: shortDay(data.date), num: true, value: (r) => r.cnt,
              render: (r) => <span className="at-bar"><i style={{ width: `${(r.cnt / s.top.cnt) * 56}px` }} /><b>{r.cnt}</b></span> },
            { key: 'prev', label: shortDay(data.prevDate), num: true, value: (r) => r.prev },
            { key: 'change', label: 'Change', num: true, value: (r) => r.change,
              render: (r) => <span className={`at-chg ${r.change > 0 ? 'up-bad' : r.change < 0 ? 'down-good' : 'same'}`}>{signed(r.change)}</span> },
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
  const { result: r } = notice
  return (
    <p className="card ar-notice good" role="status">
      No meter went above its contract demand in <b>{areaName(r.filters)}</b> on {longDay(r.date)}.
      <span>{r.summary.prevTotal ? `The day before, ${formatNumber(r.summary.prevTotal)} did.` : 'The day before, none did either.'}</span>
    </p>
  )
}
