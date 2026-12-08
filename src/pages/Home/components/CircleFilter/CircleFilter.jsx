import './CircleFilter.css'

// Clickable circle chips: show one circle's divisions, or all. Each chip carries its colour, so it is also the legend.
// circles: [{ name, color }]
export default function CircleFilter({ circles, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label="Show divisions of">
      <button type="button" className="chip" aria-pressed={!value} onClick={() => onChange(null)}>All</button>
      {circles.map((c) => (
        <button key={c.name} type="button" className="chip" style={{ '--tone': c.color }} aria-pressed={value === c.name}
          onClick={() => onChange(value === c.name ? null : c.name)}>
          <i />{c.name}
        </button>
      ))}
    </div>
  )
}
