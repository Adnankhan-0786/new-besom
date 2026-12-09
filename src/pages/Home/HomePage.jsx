import { useEffect, useRef, useState } from 'react'
import { useFillScreen } from '@/utils/fillScreen.js'
import { getHomeKpis, getHomeCharts } from '@/api/dashboard.js'
import { APP_NAME } from '@/config/app.js'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.jsx'
import NetworkTiles from './components/NetworkTiles/NetworkTiles.jsx'
import HomeCharts from './components/HomeCharts/HomeCharts.jsx'
import './HomePage.css'

// Home page: headline figures (network tiles) and the four overview charts.

// Headline figures (from the KPI list) in the shape the network tiles need.
function kpiData(kpis, network) {
  const k = Object.fromEntries(kpis.map((x) => [x.id, x]))
  return {
    counts: { discom: k.discom.value, zones: k.zone.value, circles: k.circle.value, sections: k.section.value },
    network,
    people: { consumers: k.consumers.value, active: k.active.value, sample: k.consumers.sample },
  }
}

export default function HomePage() {
  const [kpis, setKpis] = useState(null)
  const [charts, setCharts] = useState(null)
  const [error, setError] = useState('')
  const [discomLevel, setDiscomLevel] = useState('sections')
  const [zoneLevel, setZoneLevel] = useState('sections')
  const top = useRef(null)
  useFillScreen(top, Boolean(kpis && charts)) // the fountain fills the first screen; the charts start below it

  useEffect(() => {
    getHomeKpis().then(setKpis).catch((e) => setError(e.message))
    getHomeCharts().then(setCharts).catch((e) => setError(e.message))
  }, [])

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="home">
      <div className="page-head">
        <Breadcrumb items={[{ label: APP_NAME, href: '#/home' }, { label: 'Home' }]} />
        <div className="page-title-row">
          <h1 className="page-title">Home</h1>
          <p className="page-date">{today}</p>
        </div>
      </div>

      {error && <p className="card home-error" role="alert">{error}<span>Nothing was changed. Try again in a moment.</span></p>}
      {!error && !(kpis && charts) && <p className="home-wait" role="status">Reading the network…</p>}
      {kpis && charts && <div ref={top} className="home-top"><NetworkTiles {...kpiData(kpis, charts.network)} zones={charts.zones} /></div>}

      {charts && <HomeCharts charts={charts} discomLevel={discomLevel} setDiscomLevel={setDiscomLevel} zoneLevel={zoneLevel} setZoneLevel={setZoneLevel} />}
    </div>
  )
}
