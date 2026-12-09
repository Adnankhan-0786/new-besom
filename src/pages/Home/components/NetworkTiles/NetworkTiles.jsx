import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { DISCOM_COLORS, KPI_COLORS, STATUS_COLORS } from '@/config/chartColors.js'
import { formatNumber } from '@/utils/format.js'
import { useCountUp } from '@/hooks/useCountUp.js'
import './NetworkTiles.css'

// Home headline figures: each number comes with a small glassy picture of its own data.
//   counts:  { discom, zones, circles, sections }
//   network: per DISCOM { discom, zones, circles, sections }
//   zones:   per zone { zone, discom, circles, sections }
//   people:  { consumers, active, sample }  active = meters in the consumer master table (Datvis "active members")
// Pointing at a DISCOM anywhere lights up its part in every tile.

// Each DISCOM in its own project colour (DISCOM_COLORS, the same as the charts below). The glass look only adds
// a lighter tint of that same colour and a shine; it brings in no new colour.
const tone = (d) => {
  const c = DISCOM_COLORS[d] || '#94a3b8'
  return { '--d': c, '--l': `color-mix(in srgb, ${c} 55%, #fff)` }
}

function Big({ value }) {
  const ref = useCountUp(value, formatNumber)
  return <b ref={ref} className="nt-big">{formatNumber(value)}</b>
}

function Tile({ k, label, icon, value, note, children }) {
  return (
    <div className="nt-tile" style={{ '--c': KPI_COLORS[k] }}>
      <div className="nt-tile-head"><span className="nt-ic">{ICONS[icon]}</span><span className="nt-label">{label}</span></div>
      <Big value={value} />
      <div className="nt-viz">{children}</div>
      {note && <p className="nt-note">{note}</p>}
    </div>
  )
}

// Full glass ring for the active share.
function Ring({ share }) {
  const r = 44, len = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 110 110" className="nt-ring" aria-hidden="true">
      <defs>
        <linearGradient id="nt-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={`color-mix(in srgb, ${STATUS_COLORS.good} 55%, #fff)`} /><stop offset="1" stopColor={STATUS_COLORS.good} /></linearGradient>
      </defs>
      <circle cx="55" cy="55" r={r} className="track" />
      <circle cx="55" cy="55" r={r} className="fill" stroke="url(#nt-ring)" strokeDasharray={`${(share / 100) * len} ${len}`} transform="rotate(-90 55 55)" />
      <circle cx="55" cy="55" r={r} className="shine" strokeDasharray={`${(share / 100) * len} ${len}`} transform="rotate(-90 55 55)" />
      <text x="55" y="54" textAnchor="middle" className="pc">{share.toFixed(1)}%</text>
      <text x="55" y="70" textAnchor="middle" className="sub">have a meter</text>
    </svg>
  )
}

export default function NetworkTiles({ counts, network, zones = [], people }) {
  const [on, setOn] = useState(null)
  const hover = (d) => ({ onMouseEnter: () => setOn(d), onMouseLeave: () => setOn(null) })
  const off = (d) => (on && on !== d ? 'off' : '')
  const total = network.reduce((t, d) => t + d.sections, 0) || 1
  const maxZone = Math.max(...zones.map((z) => z.sections), 1)
  const maxDiscom = Math.max(...network.map((d) => d.sections), 1)
  const maxCircles = Math.max(...network.map((d) => d.circles), 1)
  const zoneList = [...zones].sort((a, b) => network.findIndex((d) => d.discom === a.discom) - network.findIndex((d) => d.discom === b.discom) || b.sections - a.sections)
  const share = people?.active != null && people?.consumers ? (people.active / people.consumers) * 100 : 0
  const noMeter = people?.active != null && people?.consumers != null ? Math.max(people.consumers - people.active, 0) : null
  const top = network[0]

  return (
    <section className="card nt" aria-label="Network at a glance">
      <header className="nt-head">
        <div><h2>Network at a glance</h2><p>Karnataka's power network, from company down to section. Point at a DISCOM to see its part.</p></div>
        {people?.sample && <span className="nt-sample">Sample</span>}
      </header>

      <div className="nt-grid">
        <Tile k="discom" label="DISCOMs" icon="building" value={counts.discom}>
          <div className="nt-chips">
            {network.map((d) => (
              <span key={d.discom} className={off(d.discom)} style={tone(d.discom)} {...hover(d.discom)}>
                <i className="glass">{d.discom[0]}</i>{d.discom}
              </span>
            ))}
          </div>
        </Tile>

        <Tile k="zones" label="Zones" icon="zone" value={counts.zones} note="Sections in each zone">
          <div className="nt-bars">
            {zoneList.map((z) => (
              <i key={z.zone} className={`glass ${off(z.discom)}`} style={{ ...tone(z.discom), height: `${18 + (z.sections / maxZone) * 82}%` }}
                title={`${z.zone}: ${formatNumber(z.sections)} sections`} {...hover(z.discom)} />
            ))}
          </div>
        </Tile>

        <Tile k="circles" label="Circles" icon="circle" value={counts.circles}>
          <div className="nt-crows">
            {network.map((d) => (
              <div key={d.discom} className={off(d.discom)} style={tone(d.discom)} {...hover(d.discom)}>
                <span>{d.discom}</span>
                <s><i className="glass" style={{ width: `${(d.circles / maxCircles) * 100}%` }} /></s>
                <b>{d.circles}</b>
              </div>
            ))}
          </div>
        </Tile>

        <Tile k="sections" label="Sections" icon="section" value={counts.sections} note={top && `${top.discom} has the most: ${Math.round((top.sections / total) * 100)}%`}>
          <div className="nt-stack">
            {network.map((d) => (
              <i key={d.discom} className={`glass ${off(d.discom)}`} style={{ ...tone(d.discom), flex: d.sections }} title={`${d.discom}: ${formatNumber(d.sections)}`} {...hover(d.discom)} />
            ))}
          </div>
        </Tile>

        {people && (
          <div className="nt-tile nt-people" style={{ '--c': KPI_COLORS.active, '--good': STATUS_COLORS.good, '--bad': STATUS_COLORS.critical }}>
            <div className="nt-people-text">
              <div className="nt-tile-head"><span className="nt-ic" style={{ '--c': KPI_COLORS.consumers }}>{ICONS.consumers}</span><span className="nt-label">Consumers</span></div>
              <Big value={people.consumers} />
              <div className="nt-split">
                <span className="yes"><i />{formatNumber(people.active)} with a meter</span>
                {noMeter != null && <span className="no"><i />{formatNumber(noMeter)} without a meter</span>}
              </div>
            </div>
            <Ring share={share} />
          </div>
        )}

        <div className="nt-tile nt-board">
          <div className="nt-board-head"><span>DISCOM</span><span>Sections</span><span>Zones · circles</span></div>
          {network.map((d) => (
            <div key={d.discom} className={`nt-row ${off(d.discom)}`} style={tone(d.discom)} {...hover(d.discom)}>
              <span className="nt-name"><i className="glass">{d.discom[0]}</i>{d.discom}</span>
              <span className="nt-meter"><i className="glass" style={{ width: `${(d.sections / maxDiscom) * 100}%` }} /><b>{formatNumber(d.sections)}</b></span>
              <span className="nt-sub">{d.zones} · {d.circles}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
