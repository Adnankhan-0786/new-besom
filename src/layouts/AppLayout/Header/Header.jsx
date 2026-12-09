import { APP_NAME } from '@/config/app.js'
import { ICONS } from '@/components/icons/Icons.jsx'
import './Header.css'

// true only under `npm run sample`: the figures are made up, so the bar says so
const SAMPLE = import.meta.env.VITE_SAMPLE === '1'

// Top bar in the login page colours. Slides away while scrolling down, returns on scroll up.
export default function Header({ hidden, menuOpen, onToggleMenu }) {
  return (
    <header className={`topbar ${hidden ? 'away' : ''}`}>
      <button type="button" className="icon-btn" onClick={onToggleMenu} aria-controls="sidebar" aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Hide menu for full screen' : 'Show menu'} title={menuOpen ? 'Full screen' : 'Show menu'}>
        {menuOpen ? ICONS.collapse : ICONS.menu}
      </button>
      <p className="topbar-title">{APP_NAME}</p>
      {SAMPLE && <span className="sample-tag" title="npm run sample: made-up figures, no database">Sample data</span>}
      <span className="brand-logo" aria-label="Infinite" role="img">
        <img src="/images/infinite-logo.webp" alt="" width="200" height="200" />
        <span className="sheen" aria-hidden="true" />
      </span>
    </header>
  )
}
