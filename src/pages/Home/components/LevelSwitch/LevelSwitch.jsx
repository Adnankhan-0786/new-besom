// Labels for the counting units a chart can switch between.
export const LEVELS = { sections: 'Sections', circles: 'Circles', zones: 'Zones' }

// Switch between counting units, e.g. Sections / Circles.
export default function LevelSwitch({ value, options, onChange, label }) {
  return (
    <div className="seg-ctl" role="group" aria-label={label}>
      {options.map((k) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{LEVELS[k]}</button>
      ))}
    </div>
  )
}
