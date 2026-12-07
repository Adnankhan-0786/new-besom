// Colours for the white dashboard. Plain, clearly different hues: blue, red, yellow, green, orange.
// A DISCOM keeps its colour everywhere. Do not reorder.
export const DISCOM_COLORS = {
  BESCOM: '#1d64e0', // blue
  HESCOM: '#e0262b', // red
  GESCOM: '#e5a800', // yellow
  MESCOM: '#14943f', // green
  CESC: '#ea580c', // orange (purple looked too close to BESCOM blue)
}

// Reserved for meter state. Never used for a series.
export const STATUS_COLORS = { good: '#0f9d58', warning: '#f29900', critical: '#d93025', muted: '#94a3b8' }

export const ACCENT = '#1d64e0'

// One colour per Home page headline figure (network levels and consumers).
export const KPI_COLORS = {
  discom: '#2f74e8', // blue
  zones: '#12a88c', // teal
  circles: '#8b5cf6', // purple
  sections: '#f29a12', // orange
  consumers: '#4f46e5', // indigo
  active: '#0f9d58', // green
}

// Consumer page: one colour per headline figure. Failure and restoration use the status colours.
export const CONSUMER_COLORS = {
  failures: STATUS_COLORS.critical,
  restorations: STATUS_COLORS.good,
  rate: '#12a88c', // teal
  eventDays: '#f29a12', // orange
  peak: '#8b5cf6', // purple
  perDay: '#2f74e8', // blue
}

// Consumer page: the three network levels in the profile card.
export const HIERARCHY_COLORS = { circle: '#2f74e8', division: '#12a88c', subdivision: '#8b5cf6' }

// Demand and Load pages: one solid colour per area (circle, division or subdivision, whichever the charts compare),
// by the area's place in the full list, never by rank, so an area keeps its colour whatever is filtered.
// Plain solid hues like the DISCOM colours (user's choice). Room for 12 areas; the order is checked for
// colour-blind separation with the dataviz validator, so keep it. A 13th area and beyond share AREA_OTHER,
// and every chart also names each area (legend, hover box, Table button), so nothing relies on colour alone.
// To add a colour: append it at the END and re-run the validator on the whole list.
export const AREA_COLORS = [
  '#1d64e0', // blue
  '#e0262b', // red
  '#e5a800', // yellow
  '#14943f', // green
  '#7c3aed', // purple
  '#ea580c', // orange
  '#0e9aa7', // teal
  '#c026d3', // magenta
  '#65a30d', // lime
  '#db2777', // pink
  '#a16207', // ochre
  '#0369a1', // deep sky blue
]
export const AREA_OTHER = '#8a94a6'

// headline colours on the Demand and Load pages
export const DEMAND_COLORS = { total: '#e2553a', areas: '#6a4ce2', divisions: '#257de0', top: '#f29a12' }
export const LOAD_COLORS = { cons: '#257de0', meters: '#00a383', avg: '#6a4ce2', top: '#f47230' }

// Load charts, bright solid colours (validated pairs, light mode): meters vs consumption, and above vs below the average use per meter.
// The above/below pair is also used in the Load search picture, so the same colour means the same thing everywhere.
export const LOAD_CHART = { meters: '#1d64e0', cons: '#f97316', above: '#e0262b', below: '#0e9f6e' }
