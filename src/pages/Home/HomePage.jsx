import { useEffect, useState } from 'react'
import { getHomeNetwork, getHomeReporting, getHomeActive } from '@/api/dashboard.js'
import { APP_NAME } from '@/config/app.js'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.jsx'
import NetworkFountain from './components/NetworkFountain/NetworkFountain.jsx'
import HomeCharts from './components/HomeCharts/HomeCharts.jsx'
import './HomePage.css'

// Home page: the network at a glance (fountain) and four overview charts, all from the database.
// The network list is quick; meters reporting and active members read the load profile, so they come in later.
export default function HomePage() {
  const [network, setNetwork] = useState(null)
  const [reporting, setReporting] = useState(null)
  const [active, setActive] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getHomeNetwork().then(setNetwork).catch((e) => setError(e.message))
    getHomeReporting().then(setReporting).catch(() => setReporting(false)) // false: the chart says it could not load; the rest still shows
    getHomeActive().then((a) => setActive(a.consumers)).catch(() => {})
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
      {!network && !error && <p className="home-wait" role="status">Reading the network…</p>}

      {network && <NetworkFountain totals={network.totals} circles={network.circles} active={active} />}
      {network && <HomeCharts network={network} reporting={reporting} />}
    </div>
  )
}
