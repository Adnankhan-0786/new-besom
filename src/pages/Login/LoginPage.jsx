import { useRef } from 'react'
import KarnatakaMap from './components/KarnatakaMap/KarnatakaMap.jsx'
import LoginForm from './components/LoginForm/LoginForm.jsx'
import { loadAppRoutes } from '@/routes/loadAppRoutes.js'
import './LoginPage.css'

export default function LoginPage({ onLogin }) {
  const page = useRef(null)
  const map = useRef(null)

  // The ESCOM lit on the map is lit in the card too. Straight to the DOM: no re-render.
  const showHot = (i) => { if (page.current) page.current.dataset.hot = i }
  // The map dives in while the dashboard file loads, then the dashboard opens on Home.
  const enter = (user) => {
    map.current?.dive(true)
    loadAppRoutes().catch(() => {})
    setTimeout(() => {
      if (!location.hash) history.replaceState(null, '', '#/home')
      onLogin(user)
    }, 750)
  }

  return (
    <div className="page" ref={page}>
      <KarnatakaMap controls={map} onHot={showHot} />

      <header className="title">
        <p className="name">Meter Data Management</p>
        <p className="sub">Electricity Supply Companies of Karnataka</p>
      </header>

      <div className="side">
        <img className="logo" src="/images/infinite-logo.webp" alt="Infinite" width="200" height="200" fetchPriority="high" />
        <main className="panel">
          <div className="rim" aria-hidden="true"><i /></div>
          <LoginForm onType={() => map.current?.pulse()} onSuccess={enter} />
        </main>
      </div>
    </div>
  )
}
