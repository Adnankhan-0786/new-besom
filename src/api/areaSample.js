// Sample data for the Demand and Load pages, made in the browser so the pages work without a backend.
// Rows have exactly the columns of the Datvis queries (backend/queries/demand.py and load.py).
// The circle, division and subdivision names are BESCOM office areas; every number is made up.

export const SAMPLE_HIERARCHY = [
  { circle: 'BANGALORE EAST', divisions: [
    { division: 'WHITEFIELD', subdivisions: ['E12 MAHADEVAPURA', 'E7 DOORAVANI NAGAR', 'E9 WHITEFIELD'] },
    { division: 'INDIRANAGAR', subdivisions: ['E1 INDIRANAGAR', 'E4 HAL'] },
  ] },
  { circle: 'BANGALORE SOUTH', divisions: [
    { division: 'HSR LAYOUT', subdivisions: ['S13 ELECTRONIC CITY', 'S8 HSR LAYOUT', 'S15 BOMMANAHALLI'] },
    { division: 'KORAMANGALA', subdivisions: ['S7 MURGESHPALYA', 'S5 KORAMANGALA', 'S6 ADUGODI'] },
    { division: 'JAYANAGAR', subdivisions: ['S1 JAYANAGAR', 'S3 JP NAGAR'] },
  ] },
  { circle: 'BANGALORE WEST', divisions: [
    { division: 'RAJARAJESHWARINAGARA', subdivisions: ['W1 AVALAHALLI', 'W4 RR NAGAR'] },
    { division: 'KENGERI', subdivisions: ['W6 KENGERI', 'W8 ULLAL'] },
  ] },
  { circle: 'BANGALORE NORTH', divisions: [
    { division: 'MALLESHWARAM', subdivisions: ['C1 RAJAJINAGARA IIND BLOCK', 'C3 MALLESHWARAM'] },
    { division: 'HEBBAL', subdivisions: ['N2 HEBBAL', 'N5 YELAHANKA'] },
  ] },
  { circle: 'KOLAR', divisions: [
    { division: 'KOLAR', subdivisions: ['KOLAR TOWN', 'MALUR'] },
    { division: 'CHIKKABALLAPURA', subdivisions: ['CHIKKABALLAPURA TOWN', 'GAURIBIDANUR'] },
  ] },
  { circle: 'TUMAKURU', divisions: [
    { division: 'TUMAKURU', subdivisions: ['TUMAKURU CITY', 'GUBBI'] },
    { division: 'TIPTUR', subdivisions: ['TIPTUR TOWN'] },
  ] },
  { circle: 'RAMANAGARA', divisions: [
    { division: 'RAMANAGARA', subdivisions: ['RAMANAGARA TOWN', 'CHANNAPATNA'] },
  ] },
  { circle: 'CHITRADURGA', divisions: [
    { division: 'CHITRADURGA', subdivisions: ['CHITRADURGA TOWN', 'HIRIYUR'] },
  ] },
]

// a small seeded random, so the same day and area always give the same numbers
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const rand = (seed) => { let t = hash(seed); return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }

// every subdivision that matches the filters: [{ circle, division, subdivision }]
function areas({ circle, division, subdivision }) {
  const out = []
  for (const c of SAMPLE_HIERARCHY) {
    if (circle && c.circle !== circle) continue
    for (const d of c.divisions) {
      if (division && d.division !== division) continue
      for (const s of d.subdivisions) if (!subdivision || s === subdivision) out.push({ circle: c.circle, division: d.division, subdivision: s })
    }
  }
  return out
}

// Query 5 rows: CIRCLE, DIVISION, SUBDIVISION, DAYPROFILE_DATE, CNT (meters over contract demand). Only CNT > 0.
export function sampleDemandRows(filters, date) {
  const rows = []
  for (const a of areas(filters)) {
    const busy = rand(a.subdivision)() // some areas cross their contract demand more often than others
    const r = rand(`${a.subdivision}|${date}|dmd`)
    const cnt = r() < 0.25 + busy * 0.2 ? 0 : Math.floor(r() * (2 + busy * 14))
    if (cnt > 0) rows.push({ CIRCLE: a.circle, DIVISION: a.division, SUBDIVISION: a.subdivision, DAYPROFILE_DATE: date, CNT: cnt })
  }
  return rows
}

// Query 6 rows: CIRCLE, DIVISION, SUBDIVISION, DAYPROFILE_DATE, CNT (meters), TOT_CONS. Only TOT_CONS > 0.
export function sampleLoadRows(filters, date) {
  const weekend = [0, 6].includes(new Date(`${date}T00:00:00`).getDay())
  const rows = []
  for (const a of areas(filters)) {
    const base = rand(a.subdivision)
    const meters = 15 + Math.floor(base() * 170) // the area's size stays the same day to day
    const perMeter = 600 + base() * 2600
    const r = rand(`${a.subdivision}|${date}|load`)
    const cnt = Math.max(1, Math.round(meters * (0.9 + r() * 0.1)))
    const tot = cnt * perMeter * (0.82 + r() * 0.34) * (weekend ? 0.86 : 1)
    rows.push({ CIRCLE: a.circle, DIVISION: a.division, SUBDIVISION: a.subdivision, DAYPROFILE_DATE: date, CNT: cnt, TOT_CONS: Math.round(tot * 1e4) / 1e4 })
  }
  return rows
}
