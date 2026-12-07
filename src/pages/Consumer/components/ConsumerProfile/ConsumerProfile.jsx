import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { HIERARCHY_COLORS } from '@/config/chartColors.js'
import { formatDate } from '@/utils/format.js'
import './ConsumerProfile.css'

// "SAMPLE CONSUMER" -> "SC"
const initials = (name) => (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

// A number with a copy button.
function IdChip({ label, value, icon }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* copying not allowed */ }
  }
  return (
    <div className="cp-chip">
      <span className="cp-chip-ic" aria-hidden="true">{ICONS[icon]}</span>
      <span className="cp-chip-text"><small>{label}</small><b>{value}</b></span>
      <button type="button" className="cp-copy" onClick={copy} aria-label={`Copy ${label}`} title={copied ? 'Copied' : `Copy ${label}`}>
        {copied ? ICONS.check : ICONS.copy}
      </button>
    </div>
  )
}

// Who the consumer is and where the meter sits: the columns of KR_CONSUMER_MTR_MASTER.
// Left, an ID card in gradient; right, the meter's place in the network.
export default function ConsumerProfile({ profile: p, sample, from, to, meters }) {
  const trail = [
    { key: 'circle', label: 'Circle', value: p.circle, icon: 'areaCircle' },
    { key: 'division', label: 'Division', value: p.division, icon: 'officeDivision' },
    { key: 'subdivision', label: 'Subdivision', value: p.subdivision, icon: 'officeSub' },
  ]
  const mono = initials(p.name)
  return (
    <section className="cp" aria-label="Consumer details">
      <div className="cp-card">
        <div className="cp-head">
          <span className="cp-mono" aria-hidden="true">{mono || ICONS.consumers}</span>
          <div className="cp-who">
            <p className="cp-kicker">Consumer{sample && <span className="cp-tag">Sample</span>}</p>
            <h2 className="cp-name">{p.name || 'Name not recorded'}</h2>
          </div>
        </div>
        <div className="cp-ids">
          <IdChip label="Account ID" value={p.accountId} icon="idcard" />
          <IdChip label="Meter Sr. No." value={p.meterNo} icon="meter" />
        </div>
      </div>

      <div className="cp-body">
        <p className="cp-section">{ICONS.pin}<span>Network location</span></p>
        <ol className="cp-trail">
          {trail.map((t, i) => (
            <li key={t.key} style={{ '--c': HIERARCHY_COLORS[t.key], '--n': HIERARCHY_COLORS[trail[i + 1]?.key] ?? HIERARCHY_COLORS[t.key], '--i': i }}>
              <span className="cp-node" aria-hidden="true">{ICONS[t.icon]}</span>
              <small>{t.label}</small>
              <b title={t.value || ''}>{t.value || '—'}</b>
            </li>
          ))}
        </ol>
        <div className="cp-foot">
          <span className="cp-pill cp-rr"><small>RR No.</small><b>{p.rrNo || '—'}</b></span>
          <span className="cp-pill cp-when">{ICONS.calendar}<b>{formatDate(from)}</b><i aria-hidden="true">→</i><b>{formatDate(to - 1)}</b></span>
          {meters.length > 1 && (
            <span className="cp-pill cp-more">This account has {meters.length} meters: the figures add them up. Search by meter number to see one.</span>
          )}
        </div>
      </div>
    </section>
  )
}
