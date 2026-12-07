import { NAV_ITEMS } from '@/config/navigation.js'
import { APP_NAME, APP_FULL_NAME } from '@/config/app.js'
import { ICONS } from '@/components/icons/Icons.jsx'
import SidebarTowers from './SidebarTowers.jsx'
import './Sidebar.css'

// Glass side menu. `open` slides it in and out; on phones it floats over the page.
export default function Sidebar({ open, path, user, onClose, onNavigate, onLogout }) {
  return (
    <aside id="sidebar" className={`sidebar ${open ? 'open' : ''}`} aria-label="Main menu">
      <div className="side-brand">
        <span className="side-mark" aria-hidden="true">M</span>
        <div>
          <p className="side-name">{APP_NAME}</p>
          <p className="side-full">{APP_FULL_NAME}</p>
        </div>
        <button type="button" className="icon-btn side-close" onClick={onClose} aria-label="Hide menu" title="Hide menu">{ICONS.collapse}</button>
      </div>

      <p className="side-group">Menu</p>
      <nav>
        <ul className="side-nav">
          {NAV_ITEMS.map((item) => (
            <li key={item.path}>
              <a href={`#${item.path}`} className={path === item.path ? 'active' : ''} aria-current={path === item.path ? 'page' : undefined} onClick={onNavigate}>
                <span className="side-ic" style={{ '--c': item.color }} aria-hidden="true">{ICONS[item.icon]}</span><span>{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <SidebarTowers />
      <div className="side-foot">
        <div className="side-user">
          <span className="avatar" aria-hidden="true">{(user?.name || user?.username || '?').slice(0, 1).toUpperCase()}</span>
          <div>
            <p className="side-user-name">{user?.username}</p>
            <p className="side-user-role">{user?.role}</p>
          </div>
        </div>
        <button type="button" className="side-logout" onClick={onLogout}>{ICONS.logout}<span>Sign out</span></button>
      </div>
    </aside>
  )
}
