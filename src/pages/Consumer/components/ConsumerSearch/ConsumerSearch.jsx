import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { formatNumber } from '@/utils/format.js'
import './ConsumerSearch.css'

const DAY = 864e5
const PERIODS = [
  { key: '1d', label: 'Today', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '3 months', days: 90 },
]
const pad = (n) => String(n).padStart(2, '0')
const toInput = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const rangeOf = (days) => ({ from: toInput(Date.now() - (days - 1) * DAY), to: toInput(Date.now()) })

// decoration only: an AC wave that drops out (failure) and comes back (restoration)
const wave = (x0, x1, y = 60, amp = 26, len = 46) => {
  let d = ''
  for (let x = x0; x <= x1; x += 2) d += `${d ? 'L' : 'M'}${x} ${(y - amp * Math.sin(((x - x0) / len) * Math.PI * 2)).toFixed(1)}`
  return d
}
const netDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const SUPPLY = wave(0, 184)
const RESTORED = wave(276, 460)

// From the database: power failures and restorations over all consumers on one day. The supply wave stops at the
// failure; the green wave after it is as long as the share of failures restored, and what is left is the red
// dashed line of supply not back yet.
function NetworkWave({ data }) {
  const { failures, restored } = data
  const share = failures ? Math.min(restored / failures, 1) : 1
  const pending = Math.max(failures - restored, 0)
  const end = 190 + 270 * share
  const pct = failures ? Math.round(share * 100) : null
  return (
    <svg className="cs-wave data" viewBox="0 0 460 120" role="img"
      aria-label={`All consumers, ${netDay(data.date)}: ${failures} power failures, ${restored} restored${pct != null ? ` (${pct}%)` : ''}${pending ? `, ${pending} not restored` : ''}.`}>
      <defs>
        <linearGradient id="cs-wave-a" x1="0" x2="1"><stop offset="0" stopColor="#5a7fb0" stopOpacity="0" /><stop offset="1" stopColor="#5a7fb0" /></linearGradient>
      </defs>
      <text x="0" y="10" className="cs-wave-cap">All consumers · {netDay(data.date)}</text>
      <path d="M0 64H460" className="cs-wave-axis" />
      <path d={wave(0, 150, 64, 22)} className="cs-wave-on" stroke="url(#cs-wave-a)" />
      <path d="M150 64H190" className="cs-wave-off" />
      {share > 0 && <path d={wave(190, end, 64, 22)} className="cs-wave-back" />}
      {pending > 0 && <path d={`M${end} 64H460`} className="cs-wave-off" />}
      <circle cx="150" cy="64" r="5" className="cs-wave-dot fail" />
      {share > 0 && <circle cx="190" cy="64" r="5" className="cs-wave-dot ok" />}
      <text x="150" y="32" className="cs-wave-t fail">{formatNumber(failures)} failures</text>
      <text x={Math.max((190 + end) / 2, 236)} y="110" className="cs-wave-t ok">{formatNumber(restored)} restored{pct != null ? ` · ${pct}%` : ''}</text>
      {pending > 0 && <text x="460" y="32" textAnchor="end" className="cs-wave-t fail end">{formatNumber(pending)} not restored</text>}
    </svg>
  )
}

// Search by account ID or meter serial number, for a period.
// Calls onAnalyse({ accountId, meterNo, from, to }) with the dates as 'YYYY-MM-DD'.
// compact: after a result, only the form shows, as a slim bar, so the result gets the screen.
// network: yesterday's failures and restorations over all consumers (src/api/snapshot.js), written on the wave;
// without it the wave is plain decoration.
export default function ConsumerSearch({ initial, busy, onAnalyse, compact, network }) {
  const [accountId, setAccountId] = useState(initial?.accountId ?? '')
  const [meterNo, setMeterNo] = useState(initial?.meterNo ?? '')
  const [period, setPeriod] = useState('7d')
  const [dates, setDates] = useState(rangeOf(7))
  const [error, setError] = useState('')

  const pickPeriod = (p) => { setPeriod(p.key); setDates(rangeOf(p.days)) }
  const setDate = (k, v) => { setPeriod('custom'); setDates({ ...dates, [k]: v }) }

  const submit = (e) => {
    e.preventDefault()
    if (!accountId.trim() && !meterNo.trim()) return setError('Enter an account ID or a meter serial number.')
    if (!dates.from || !dates.to || dates.from > dates.to) return setError('Choose a period: the From date must be on or before the To date.')
    setError('')
    onAnalyse({ accountId, meterNo, from: dates.from, to: dates.to })
  }

  const today = toInput(Date.now())
  return (
    <section className={`cs ${compact ? 'compact' : ''}`} aria-labelledby="cs-title">
      <div className="cs-hero">
        <div className="cs-intro">
          <p className="cs-kicker">{ICONS.pulse}<span>Consumer analytics</span></p>
          <h1 id="cs-title" className="cs-title">Consumer Data</h1>
          <p className="cs-lead">Meter events, failures and restorations, day by day, for any period.</p>
        </div>
        {network ? <NetworkWave data={network} /> : (
          <svg className="cs-wave" viewBox="0 0 460 120" aria-hidden="true">
            <defs>
              <linearGradient id="cs-wave-a" x1="0" x2="1"><stop offset="0" stopColor="#5a7fb0" stopOpacity="0" /><stop offset="1" stopColor="#5a7fb0" /></linearGradient>
            </defs>
            <path d="M0 60H460" className="cs-wave-axis" />
            <path d={SUPPLY} className="cs-wave-on" stroke="url(#cs-wave-a)" />
            <path d="M184 60H276" className="cs-wave-off" />
            <circle cx="184" cy="60" r="5" className="cs-wave-dot fail" />
            <circle cx="276" cy="60" r="5" className="cs-wave-dot ok" />
            <path d={RESTORED} className="cs-wave-back" />
            <text x="230" y="44" className="cs-wave-t fail">failure</text>
            <text x="230" y="90" className="cs-wave-t ok">restored ↗</text>
          </svg>
        )}
      </div>

      <form className="cs-form" onSubmit={submit} noValidate>
        <label className="cs-field cs-account">
          <span className="cs-label">Account ID</span>
          <span className="cs-input">{ICONS.idcard}
            <input value={accountId} onChange={(e) => setAccountId(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="Enter account ID" />
          </span>
        </label>
        <span className="cs-or" aria-hidden="true">or</span>
        <label className="cs-field cs-meter">
          <span className="cs-label">Meter Sr. No.</span>
          <span className="cs-input">{ICONS.meter}
            <input value={meterNo} onChange={(e) => setMeterNo(e.target.value)} autoComplete="off" placeholder="Enter meter serial number" />
          </span>
        </label>

        <fieldset className="cs-period">
          <legend className="cs-label">Period</legend>
          <div className="cs-chips" style={{ '--n': PERIODS.length + 1 }}>
            {PERIODS.map((p) => (
              <button key={p.key} type="button" aria-pressed={period === p.key} onClick={() => pickPeriod(p)}>{p.label}</button>
            ))}
            <button type="button" aria-pressed={period === 'custom'} onClick={() => setPeriod('custom')}>Custom</button>
          </div>
          <div className="cs-dates">
            <label><span>From</span><input type="date" value={dates.from} max={dates.to || today} onChange={(e) => setDate('from', e.target.value)} /></label>
            <label><span>To</span><input type="date" value={dates.to} min={dates.from} max={today} onChange={(e) => setDate('to', e.target.value)} /></label>
          </div>
        </fieldset>

        <button type="submit" className="cs-go" disabled={busy}>
          {ICONS.search}<span>{busy ? 'Analysing…' : 'Analyse'}</span>
        </button>
        {error && <p className="cs-error" role="alert">{error}</p>}
      </form>
    </section>
  )
}
