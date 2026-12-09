import { useEffect, useState } from 'react'
import ChartCard from '@/components/charts/ChartCard.jsx'
import Tooltip, { useTooltip } from '@/components/charts/Tooltip.jsx'
import { STATUS_COLORS } from '@/config/chartColors.js'
import { useElementWidth } from '@/hooks/useElementWidth.js'
import { formatNumber, formatPercent } from '@/utils/format.js'
import './EfficiencyRatio.css'

// Efficiency ratio: how often the supply came back for every failure in the period.
// The dial is a grey track filled from 0 up to the restoration rate, in the colour of its zone (red below 80%,
// amber up to 95%, green above); a plain sentence says the same in words, and one bar splits the failures
// into restored and not restored yet.
const CX = 120, CY = 112, R = 86
const polar = (pct, r = R) => {
  const a = Math.PI * (1 - Math.min(Math.max(pct, 0), 100) / 100)
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)]
}
const arc = (p0, p1, r = R) => {
  const [x0, y0] = polar(p0, r), [x1, y1] = polar(p1, r)
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}
const ZONES = [
  { from: 0, to: 80, color: STATUS_COLORS.critical, label: 'Low' },
  { from: 80, to: 95, color: STATUS_COLORS.warning, label: 'Fair' },
  { from: 95, to: 101, color: STATUS_COLORS.good, label: 'Good' },
]

// counts from 0 up to the value once, in about a second (shows the value at once if motion is reduced)
function useCountUp(value) {
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (value == null || matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return }
    let frame, start
    const step = (t) => {
      start ??= t
      const k = Math.min((t - start) / 1000, 1)
      setShown(value * (1 - (1 - k) ** 3))
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}

export default function EfficiencyRatio({ summary: s, className = '' }) {
  const [box, width] = useElementWidth()
  const [tip, show, hide] = useTooltip()
  const rate = s.restoreRate
  const fill = rate == null ? 100 : Math.min(rate, 100)
  const zone = rate == null ? ZONES[2] : ZONES.find((z) => fill < z.to)
  const restored = Math.min(s.restorations, s.failures)
  const pending = Math.max(s.failures - s.restorations, 0)
  const extra = Math.max(s.restorations - s.failures, 0)
  const counted = useCountUp(rate == null ? null : fill)

  const rows = [
    { color: STATUS_COLORS.critical, value: formatNumber(s.failures), label: 'power failures' },
    { color: STATUS_COLORS.good, value: formatNumber(s.restorations), label: 'times supply came back' },
    ...(pending ? [{ color: STATUS_COLORS.critical, value: formatNumber(pending), label: 'not back yet' }] : []),
  ]
  const point = (e) => {
    const b = box.current.getBoundingClientRect()
    show(e.clientX - b.left, e.clientY - b.top, rate == null ? 'No failures' : `${formatPercent(rate, 0)} restored`, rows)
  }

  const sentence = s.failures === 0
    ? 'No power failure in this period.'
    : pending
      ? <>Supply came back <b>{formatNumber(restored)}</b> of <b>{formatNumber(s.failures)}</b> times; <em>{formatNumber(pending)} not back yet</em>.</>
      : <>Supply came back every time: <b>{formatNumber(restored)}</b> of <b>{formatNumber(s.failures)}</b>.</>

  return (
    <ChartCard className={className} icon="gauge" title="Efficiency ratio" subtitle="How often the supply came back for every failure"
      table={{ columns: ['Event', 'Count'], rows: [['Power failures', formatNumber(s.failures)], ['Supply came back', formatNumber(s.restorations)], ['Not back yet', formatNumber(pending)], ['Restoration rate', rate == null ? '—' : formatPercent(rate, 0)]] }}>
      <div className="ef" ref={box} onPointerLeave={hide} style={{ '--zone': zone.color }}>
        <div className="ef-dial" role="img" onPointerMove={point}
          aria-label={rate == null ? 'No failures in this period' : `Restoration rate ${formatPercent(rate, 0)}, ${zone.label.toLowerCase()}`}>
          <svg viewBox="0 0 240 128" aria-hidden="true">
            <path d={arc(0, 100)} className="ef-track" />
            <path d={arc(0, fill)} className="ef-fill" pathLength="100" style={{ '--len': fill }} />
            {[80, 95].map((t) => { const [x0, y0] = polar(t, R + 11), [x1, y1] = polar(t, R + 17); return <line key={t} x1={x0} y1={y0} x2={x1} y2={y1} className="ef-mark" /> })}
            {[0, 50, 100].map((t) => { const [x, y] = polar(t, R + 24); return <text key={t} x={x} y={y + 3} className="ef-scale">{t}</text> })}
            <g className="ef-needle" style={{ '--to': `${(fill / 100) * 180 - 90}deg` }}>
              <path d={`M${CX - 3.5} ${CY} L${CX} ${CY - R + 22} L${CX + 3.5} ${CY} Z`} />
            </g>
            <circle cx={CX} cy={CY} r="8" className="ef-hub" />
          </svg>
          <p className="ef-read">
            <b>{counted == null ? '—' : `${Math.round(counted)}%`}</b>
            <span className="ef-badge">{rate == null ? 'No failures' : zone.label}</span>
          </p>
        </div>

        <p className="ef-say">{sentence}</p>

        {s.failures > 0 && (
          <div className="ef-split" aria-hidden="true">
            <span className="ok" style={{ flexGrow: restored }} />
            {pending > 0 && <span className="wait" style={{ flexGrow: pending }} />}
          </div>
        )}
        <dl className="ef-keys">
          <div><dt><i className="fail" />Failures</dt><dd>{formatNumber(s.failures)}</dd></div>
          <div><dt><i className="ok" />Came back</dt><dd>{formatNumber(s.restorations)}</dd></div>
          <div><dt><i className="wait" />Not back yet</dt><dd className={pending ? 'bad' : ''}>{formatNumber(pending)}</dd></div>
        </dl>
        {extra > 0 && <p className="ef-note">{formatNumber(extra)} more came back than failed here: supply lost before this period came back in it.</p>}
        <Tooltip tip={tip} width={width} />
      </div>
    </ChartCard>
  )
}
