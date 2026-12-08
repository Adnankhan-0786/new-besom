import { useState } from 'react'
import { ICONS } from '@/components/icons/Icons.jsx'
import { ymd } from '@/api/area.js'
import { formatNumber, formatUse } from '@/utils/format.js'
import './AreaSearch.css'

const DAY = 864e5
const STRIP = 7 // days shown at a time, newest on the right; the arrows slide them a day at a time
const part = (d, o) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', o)

// Search by Circle / Division / Subdivision for one date (the Datvis area queries take one date).
// Calls onAnalyse({ circle, division, subdivision, date: 'YYYY-MM-DD' }); an empty level means "all".
// art: 'demand' or 'load', the drawing at the top right. artData: its figures (src/api/snapshot.js);
// until they arrive, or if they fail, the drawing is plain decoration.
// compact: after a result, only the form shows, as a slim bar, so the result gets the screen.
export default function AreaSearch({ id, kicker, title, lead, art, artData, hierarchy, busy, onAnalyse, compact }) {
  const [circle, setCircle] = useState('')
  const [division, setDivision] = useState('')
  const [subdivision, setSubdivision] = useState('')
  const [date, setDate] = useState(ymd(Date.now() - DAY))
  const [error, setError] = useState('')
  const [back, setBack] = useState(0) // how many days the strip has slid back from yesterday
  const [dir, setDir] = useState('') // which way it last slid, for the animation

  const circleRow = hierarchy?.find((c) => c.circle === circle)
  const divisions = circleRow ? circleRow.divisions : []
  const subdivisions = divisions.find((d) => d.division === division)?.subdivisions || []
  const today = ymd(Date.now())
  const yesterday = ymd(Date.now() - DAY)
  const days = Array.from({ length: STRIP }, (_, i) => ymd(Date.now() - (STRIP - i + back) * DAY))
  const slide = (step) => { setDir(step > 0 ? 'older' : 'newer'); setBack((b) => Math.max(0, b + step)) }
  const openCalendar = (e) => { const input = e.currentTarget.querySelector('input'); try { input.showPicker() } catch { input.focus() } }
  // a date from the calendar: slide the strip so that date is the newest card
  const pickDate = (v) => {
    if (!v) return
    setDate(v)
    if (!days.includes(v)) {
      const b = Math.max(0, Math.round((new Date(`${yesterday}T00:00:00`) - new Date(`${v}T00:00:00`)) / DAY))
      setDir(b > back ? 'older' : 'newer'); setBack(b)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (!date) return setError('Choose a date.')
    if (date > today) return setError('The date cannot be in the future.')
    setError('')
    onAnalyse({ circle, division, subdivision, date })
  }

  const select = (label, value, onChange, options, all, disabled) => (
    <label className="as-field">
      <span className="as-label">{label}</span>
      <span className={`as-select ${disabled ? 'off' : ''}`}>
        <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
          <option value="">{all}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </span>
    </label>
  )

  return (
    <section className={`as ${compact ? 'compact' : ''}`} aria-labelledby={id}>
      <div className="as-hero">
        <div className="as-intro">
          <p className="as-kicker">{ICONS.pulse}<span>{kicker}</span></p>
          <h1 id={id} className="as-title">{title}</h1>
          <p className="as-lead">{lead}</p>
        </div>
        {art === 'demand' ? (artData ? <DemandTrend data={artData} /> : <DemandArt />) : (artData ? <LoadByCircle data={artData} /> : <LoadArt />)}
      </div>

      <form className="as-form" onSubmit={submit} noValidate>
        <div className="as-areas">
          {select('Circle', circle, (v) => { setCircle(v); setDivision(''); setSubdivision('') }, (hierarchy || []).map((c) => c.circle), 'All circles', !hierarchy)}
          {select('Division', division, (v) => { setDivision(v); setSubdivision('') }, divisions.map((d) => d.division), circle ? 'All divisions' : 'Choose a circle first', !circle)}
          {select('Subdivision', subdivision, setSubdivision, subdivisions, division ? 'All subdivisions' : 'Choose a division first', !division)}
        </div>

        <fieldset className="as-date">
          <legend className="as-label">Date</legend>
          <div className="as-strip">
            <button type="button" className="as-arrow" onClick={() => slide(1)} aria-label="Earlier day" title="Earlier day">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
            </button>
            <div className={`as-days ${dir}`} key={back} role="radiogroup" aria-label="Date" style={{ '--n': STRIP }}>
              {days.map((d, i) => (
                <button key={d} type="button" role="radio" aria-checked={date === d} className="as-dayc" style={{ '--i': i }} onClick={() => setDate(d)}
                  aria-label={part(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} title={d === yesterday ? 'Yesterday (latest day)' : undefined}>
                  <small>{part(d, { weekday: 'short' })}</small>
                  <b>{part(d, { day: 'numeric', month: 'short', year: d.slice(0, 4) === yesterday.slice(0, 4) ? undefined : '2-digit' })}</b>
                </button>
              ))}
            </div>
            <button type="button" className="as-arrow" onClick={() => slide(-1)} disabled={back === 0} aria-label="Later day" title="Later day">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
            </button>
            <span className="as-cal" onClick={openCalendar} title="Choose any date">
              {ICONS.calendar}<span>Choose date</span>
              <input type="date" value={date} max={yesterday} onChange={(e) => pickDate(e.target.value)} aria-label="Choose any date" />
            </span>
            {!days.includes(date) && (
              <button type="button" className="as-picked" onClick={() => { setDate(''); pickDate(date) }} title="Show the chosen date">
                Selected: <b>{part(date, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
              </button>
            )}
          </div>
        </fieldset>

        <button type="submit" className="as-go" disabled={busy || !hierarchy}>
          {ICONS.search}<span>{busy ? 'Analysing…' : 'Analyse'}</span>
        </button>
        {error && <p className="as-error" role="alert">{error}</p>}
      </form>
    </section>
  )
}

// a day's demand curve that rises above the dashed contract-demand line (decoration only)
function DemandArt() {
  const pts = Array.from({ length: 49 }, (_, i) => {
    const x = i * 9
    const h = i / 48
    const y = 92 - 30 * Math.exp(-(((h - 0.36) / 0.11) ** 2)) - 58 * Math.exp(-(((h - 0.78) / 0.09) ** 2)) - 10 * Math.sin(h * 9)
    return [x, Math.round(y * 10) / 10]
  })
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  return (
    <svg className="as-art" viewBox="0 0 432 120" aria-hidden="true">
      <defs>
        <linearGradient id="as-dmd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a7fb0" stopOpacity=".18" /><stop offset="1" stopColor="#5a7fb0" stopOpacity="0" /></linearGradient>
        <clipPath id="as-over"><rect x="0" y="0" width="432" height="50" /></clipPath>
      </defs>
      <path d={`${line}L432 118L0 118Z`} fill="url(#as-dmd)" className="as-art-fill" />
      <path d={line} className="as-art-line" />
      <path d={line} className="as-art-over" clipPath="url(#as-over)" />
      <path d="M0 50H432" className="as-art-limit" />
      <text x="4" y="44" className="as-art-t">contract demand</text>
      <text x="340" y="22" className="as-art-t hot">over the limit</text>
    </svg>
  )
}

// Load utilisation in one picture: each bar is one area's consumption, the dashed line is the average,
// and the areas using more than the average stand out in the warm colour (decoration only).
function LoadArt() {
  const bars = [38, 52, 46, 58, 50, 88, 62, 95, 56, 48, 76, 44, 40, 54, 50]
  const avg = 66 // bar height of the average line
  return (
    <svg className="as-art load" viewBox="0 0 432 120" aria-hidden="true">
      {bars.map((h, i) => (
        <rect key={i} x={6 + i * 28} y={112 - h} width="18" height={h} rx="4" className={`as-art-bar ${h > avg ? 'hi' : ''}`} style={{ '--i': i }} />
      ))}
      <path d={`M0 ${112 - avg}H432`} className="as-art-avg" />
      <text x="4" y={112 - avg - 6} className="as-art-t">average use</text>
      <text x="300" y="10" className="as-art-t hot">above average</text>
      <path d="M300 14L226 18" className="as-art-pin" />
    </svg>
  )
}

const dayShort = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const dayLong = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
// a smooth line through points [[x, y]] (Catmull-Rom turned into curves)
const smooth = (p) => p.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`
  const [x0, y0] = p[i - 2] || p[i - 1], [x1, y1] = p[i - 1], [x3, y3] = p[i + 1] || [x, y]
  return `C${x1 + (x - x0) / 6} ${y1 + (y - y0) / 6} ${x - (x3 - x1) / 6} ${y - (y3 - y1) / 6} ${x} ${y}`
}).join('')

// Demand, from the database: meters over contract demand in all circles, on the 7 latest days with readings.
// The scale leaves room below the lowest day (one and a half times the spread), so a small change looks small
// and a big one big. Only the highest and the latest day are written (each day's figure is on hover);
// the dashed line is the average and days above it are warm.
function DemandTrend({ data }) {
  const vals = data.days.map((d) => d.total)
  const avg = vals.reduce((t, v) => t + v, 0) / vals.length
  const max = Math.max(...vals), min = Math.min(...vals)
  const spread = Math.max(max - min, max * 0.05)
  const lo = Math.max(0, min - spread * 1.5), hi = max + spread * 0.1
  const y = (v) => 100 - ((v - lo) / (hi - lo)) * 70
  const step = 396 / (vals.length - 1)
  const pts = vals.map((v, i) => [18 + i * step, Math.round(y(v) * 10) / 10])
  const line = smooth(pts)
  const last = data.days.at(-1)
  const peak = vals.indexOf(max)
  const ya = y(avg)
  return (
    <svg className="as-art data" viewBox="0 0 432 128" role="img" aria-label={`Meters over contract demand, ${vals.length} days up to ${dayLong(last.date)}: ${vals.map(formatNumber).join(', ')}. Average ${formatNumber(Math.round(avg))}.`}>
      <defs><linearGradient id="as-dmd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a7fb0" stopOpacity=".2" /><stop offset="1" stopColor="#5a7fb0" stopOpacity="0" /></linearGradient></defs>
      <text x="0" y="11" className="as-art-cap">Meters over demand · {vals.length} days</text>
      <text x="432" y="11" textAnchor="end" className="as-art-t">- - avg {formatNumber(Math.round(avg))}</text>
      <path d={`${line}L${pts.at(-1)[0]} 100L${pts[0][0]} 100Z`} fill="url(#as-dmd)" className="as-art-fill" />
      <path d="M0 100H432" className="as-art-base" />
      <path d={`M0 ${ya}H432`} className="as-art-limit" />
      <path d={line} className="as-art-line" />
      {pts.map(([px, py], i) => (
        <g key={data.days[i].date} className="as-art-pt" style={{ '--i': i }}>
          <circle cx={px} cy={py} r={i === pts.length - 1 ? 4.5 : 3.5} className={vals[i] > avg ? 'hot' : ''}><title>{`${dayLong(data.days[i].date)}: ${formatNumber(vals[i])} meters`}</title></circle>
          {(i === pts.length - 1 || i === peak) && <text x={px} y={py - 8} textAnchor={i === pts.length - 1 ? 'end' : 'middle'} dx={i === pts.length - 1 ? 6 : 0} className={`as-art-num ${vals[i] > avg ? 'hot' : ''}`}>{formatNumber(vals[i])}</text>}
          {(i === 0 || i === pts.length - 1) && <text x={px} y="122" textAnchor={i ? 'end' : 'start'} dx={i ? 6 : -6} className={`as-art-day ${i ? 'now' : ''}`}>{dayShort(data.days[i].date)}</text>}
        </g>
      ))}
    </svg>
  )
}

// Load, from the database: consumption per consumer in each circle on the latest day with readings,
// highest first. The highest and the lowest bar have their figure (every bar's on hover); the dashed line is the average over all circles; circles above it are
// in the warm colour. The highest and the lowest circle are named.
function LoadByCircle({ data }) {
  const list = data.circles
  const top = Math.max(...list.map((c) => c.avg), data.avg) * 1.2
  const h = (v) => (v / top) * 72
  const slot = 432 / list.length, w = Math.min(30, slot * 0.62)
  const ya = 104 - h(data.avg)
  const short = (n) => String(n).replace(/^BANGALORE /, 'BLR ')
  const cx = (i) => Math.min(Math.max(i * slot + slot / 2, 40), 392)
  return (
    <svg className="as-art load data" viewBox="0 0 432 128" role="img" aria-label={`Consumption per consumer by circle, ${dayLong(data.date)}: ${list.map((c) => `${c.name} ${formatUse(c.avg)}`).join(', ')}. Average ${formatUse(data.avg)}.`}>
      <text x="0" y="11" className="as-art-cap">Use per consumer · {dayLong(data.date)}</text>
      <text x="432" y="11" textAnchor="end" className="as-art-t">- - avg {formatUse(data.avg)}</text>
      <path d="M0 104H432" className="as-art-base" />
      {list.map((c, i) => (
        <g key={c.name}>
          <rect x={i * slot + (slot - w) / 2} y={104 - h(c.avg)} width={w} height={h(c.avg)} rx="4" className={`as-art-bar ${c.avg > data.avg ? 'hi' : ''}`} style={{ '--i': i }}>
            <title>{`${c.name}: ${formatUse(c.avg)} per consumer · ${formatNumber(c.meters)} consumers`}</title>
          </rect>
          {(i === 0 || i === list.length - 1) && <text x={cx(i)} y={104 - h(c.avg) - 5} textAnchor="middle" className={`as-art-num ${c.avg > data.avg ? 'hot' : ''}`}>{formatUse(c.avg)}</text>}
        </g>
      ))}
      <path d={`M0 ${ya}H432`} className="as-art-avg" />
      <text x={cx(0)} y="122" textAnchor="middle" className="as-art-val hot">{short(list[0].name)}</text>
      {list.length > 1 && <text x={cx(list.length - 1)} y="122" textAnchor="middle" className="as-art-day now">{short(list.at(-1).name)}</text>}
    </svg>
  )
}
