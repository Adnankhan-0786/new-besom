// Home page data, all from the database (backend/queries/home.py):
//   GET /api/home/network    totals and one row per division (subdivisions, consumers, meters)
//   GET /api/home/reporting  meters that sent a load profile, per day
//   GET /api/home/active     active members: consumers whose meter sent a load profile on one day
import { call, ymd } from '@/api/area.js'
import { AREA_COLORS, AREA_OTHER } from '@/config/chartColors.js'

const DAY = 864e5
const yesterday = () => ymd(Date.now() - DAY)
const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0)

// -> { totals: { circles, divisions, subdivisions, consumers, meters },
//      circles: [{ name, color, divisions, subdivisions, consumers, meters }],
//      divisions: [{ name, circle, color, subdivisions, consumers, meters }] }
// Each circle keeps one colour by its place in the list (the 13th and later share the grey "other" colour).
export async function getHomeNetwork() {
  const { totals, divisions } = await call('/api/home/network')
  const names = [...new Set(divisions.map((d) => d.circle))]
  const color = new Map(names.map((n, i) => [n, AREA_COLORS[i] ?? AREA_OTHER]))
  const circles = names.map((name) => {
    const rows = divisions.filter((d) => d.circle === name)
    return { name, color: color.get(name), divisions: rows.length, subdivisions: sum(rows, 'subdivisions'), consumers: sum(rows, 'consumers'), meters: sum(rows, 'meters') }
  })
  return {
    totals,
    circles,
    divisions: divisions.map((d) => ({ ...d, name: d.division, color: color.get(d.circle) })),
  }
}

// Meters that sent a load profile on each of the last `days` days up to yesterday.
// -> [{ date: Date, value }] oldest first
export async function getHomeReporting(days = 14) {
  const body = await call(`/api/home/reporting?days=${days}&end=${yesterday()}`)
  return body.days.map((d) => ({ date: new Date(`${d.date}T00:00:00`), value: d.meters }))
}

// Active members yesterday. -> { date: 'YYYY-MM-DD', consumers }
export async function getHomeActive() {
  return call(`/api/home/active?date=${yesterday()}`)
}
