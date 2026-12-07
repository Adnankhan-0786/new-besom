import { ICONS } from '@/components/icons/Icons.jsx'
import './Breadcrumb.css'

// items: [{ label, href }]. The last item is the current page.
export default function Breadcrumb({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1
          return (
            <li key={it.label}>
              {last ? <span aria-current="page">{it.label}</span> : <a href={it.href}>{it.label}</a>}
              {!last && <span className="sep">{ICONS.chevron}</span>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
