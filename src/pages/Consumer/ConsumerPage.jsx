import { useEffect, useRef, useState } from 'react'
import { getConsumerAnalysis } from '@/api/consumer.js'
import { APP_NAME } from '@/config/app.js'
import { STATUS_COLORS } from '@/config/chartColors.js'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.jsx'
import ConsumerSearch from './components/ConsumerSearch/ConsumerSearch.jsx'
import { getNetworkEvents } from '@/api/snapshot.js'
import ConsumerProfile from './components/ConsumerProfile/ConsumerProfile.jsx'
import EventStats from './components/EventStats/EventStats.jsx'
import DailyEvents from './components/DailyEvents/DailyEvents.jsx'
import EfficiencyRatio from './components/EfficiencyRatio/EfficiencyRatio.jsx'
import FailureCalendar from './components/FailureCalendar/FailureCalendar.jsx'
import DailyRecords from './components/DailyRecords/DailyRecords.jsx'
import './ConsumerPage.css'

// Consumer page: search one consumer's meter and see its power failures and restorations.
// Everything shown comes from the Datvis consumer query: failures and restorations per day
// (see backend/queries/consumer.py and src/api/consumer.js).
export default function ConsumerPage() {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null) // { kind: 'missing', query } or { kind: 'error', message }
  const [run, setRun] = useState(0) // changes on every result, so the result opens again
  const latest = useRef(0)
  const resultBox = useRef(null)
  const [network, setNetwork] = useState(null) // yesterday's network figures for the wave; none with the backend yet
  useEffect(() => { getNetworkEvents().then(setNetwork).catch(() => {}) }, [])

  const analyse = async (query) => {
    const id = ++latest.current
    setBusy(true)
    let result = null
    let problem = null
    try {
      result = await getConsumerAnalysis(query)
      if (!result) problem = { kind: 'missing', query }
    } catch (e) {
      problem = { kind: 'error', message: e.message }
    }
    if (id !== latest.current) return // a newer search was started
    setData(result)
    setNotice(problem)
    setRun(id)
    setBusy(false)
    if (!result) return
    // bring the result into view as it opens
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('lite')
    requestAnimationFrame(() => resultBox.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })) // the result fills the screen; the slim search bar stays just above it
  }

  const colors = { '--fail': STATUS_COLORS.critical, '--ok': STATUS_COLORS.good, '--warn': STATUS_COLORS.warning }
  return (
    <div className="consumer" style={colors}>
      <div className="page-head">
        <Breadcrumb items={[{ label: APP_NAME, href: '#/home' }, { label: 'Consumer' }]} />
      </div>

      <ConsumerSearch busy={busy} onAnalyse={analyse} compact={!!data} network={network} />

      <div ref={resultBox} className="cr-anchor" />
      {!data && busy && <p className="cr-wait" role="status"><i aria-hidden="true" />Reading meter events…</p>}
      {notice && !busy && <Notice key={run} notice={notice} />}
      {data && (
        <div key={run} className={`cr ${busy ? 'busy' : ''}`} aria-busy={busy}>
          <ConsumerProfile profile={data.profile} from={data.from} to={data.to} meters={data.meters} />
          {data.truncated && <p className="card cr-note">Too many events in this period: only the first part is counted. Choose a shorter period.</p>}
          <EventStats summary={data.summary} />
          <div className="cr-grid">
            <DailyEvents className="wide" daily={data.days} />
            <EfficiencyRatio summary={data.summary} />
            <FailureCalendar days={data.days} />
            <DailyRecords className="wide" records={data.records} />
          </div>
        </div>
      )}
    </div>
  )
}

function Notice({ notice }) {
  if (notice.kind === 'error') {
    return <p className="card cr-missing" role="alert">{notice.message}<span>Nothing was changed. Try again in a moment.</span></p>
  }
  const { accountId, meterNo } = notice.query
  return (
    <p className="card cr-missing" role="alert">
      No records found for {accountId.trim() ? <>account ID <b>{accountId.trim()}</b></> : <>meter <b>{meterNo.trim()}</b></>} in this period.
      <span>Check the number, or choose a longer period.</span>
    </p>
  )
}
