import './Skeleton.css'

// Shown while a search runs: grey shapes of the KPI cards and the first charts, with a soft light passing over
// them, so the page keeps its shape and the wait feels shorter. label is read out by screen readers.
export default function Skeleton({ label, kpis = 4, profile = false }) {
  return (
    <div className="sk" role="status" aria-label={label}>
      {profile && <div className="sk-block sk-profile" />}
      <div className="sk-row" style={{ '--n': kpis }}>
        {Array.from({ length: kpis }, (_, i) => <div key={i} className="sk-block sk-kpi" style={{ '--i': i }}><i /><b /><s /></div>)}
      </div>
      <div className="sk-charts">
        <div className="sk-block sk-chart wide"><b /><s /></div>
        <div className="sk-block sk-chart"><b /><s /></div>
      </div>
      <p className="sk-label">{label}</p>
    </div>
  )
}
