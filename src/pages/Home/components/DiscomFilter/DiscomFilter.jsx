import './DiscomFilter.css'

// Clickable DISCOM chips: show one DISCOM's zones, or all. Each chip carries its colour, so it is also the legend.
// discoms: [{ discom, color }]
export default function DiscomFilter({ discoms, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label="Show zones of">
      <button type="button" className="chip" aria-pressed={!value} onClick={() => onChange(null)}>All</button>
      {discoms.map((d) => (
        <button key={d.discom} type="button" className="chip" style={{ '--tone': d.color }} aria-pressed={value === d.discom}
          onClick={() => onChange(value === d.discom ? null : d.discom)}>
          <i />{d.discom}
        </button>
      ))}
    </div>
  )
}
