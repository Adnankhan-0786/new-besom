import { useEffect, useState } from 'react'
import Sidebar from './Sidebar/Sidebar.jsx'
import Header from './Header/Header.jsx'
import Footer from './Footer/Footer.jsx'
import { useHideOnScroll } from '@/hooks/useScrollDirection.js'
import './AppLayout.css'

const KEY = 'mdm.menu'
const phone = () => window.matchMedia('(max-width: 900px)').matches

function firstMenuState() {
  if (phone()) return false
  try { return localStorage.getItem(KEY) !== 'closed' } catch { return true }
}

// Signed-in frame: glass side menu, top bar, and the page.
export default function AppLayout({ path, user, onLogout, children }) {
  const [open, setOpen] = useState(firstMenuState)
  const headerHidden = useHideOnScroll()

  const toggle = (next = !open) => {
    setOpen(next)
    if (!phone()) try { localStorage.setItem(KEY, next ? 'open' : 'closed') } catch {}
  }

  // Phones: Escape closes the floating menu.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && open && phone()) setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className={`shell ${open ? 'menu-open' : 'menu-closed'}`}>
      <Sidebar open={open} path={path} user={user} onClose={() => toggle(false)}
        onNavigate={() => phone() && setOpen(false)} onLogout={onLogout} />
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="main">
        <Header hidden={headerHidden} menuOpen={open} onToggleMenu={() => toggle()} />
        <main className="content" id="content">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
