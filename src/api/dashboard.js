// Home page data, all from the database (backend/queries/home.py):
//   GET /api/home/network    totals and one row per circle (its DISCOM, zone, sections, consumers)
//   GET /api/home/reporting  meters that sent a load profile, per day, and on any of those days
//   GET /api/home/growth     meters installed till the end of each month
//   GET /api/home/active     active members: consumers whose meter sent a load profile on one day
import { call, ymd } from '@/api/area.js'
import { DISCOM_COLORS, AREA_COLORS, AREA_OTHER } from '@/config/chartColors.js'

const DAY = 864e5
const yesterday = () => ymd(Date.now() - DAY)
const OTHER = 'Other' // circles whose DISCOM is not known

// Adds up rows by one key: [{ name, circles, sections, consumers, zones: Set }]
function groupBy(rows, key) {
  const out = new Map()
  for (const r of rows) {
    const name = r[key] || OTHER
    const g = out.get(name) || { name, circles: 0, sections: 0, consumers: 0, zoneSet: new Set(), discom: r.discom || OTHER }
    g.circles += 1
    g.sections += r.sections
    g.consumers += r.consumers
    if (r.zone) g.zoneSet.add(r.zone)
    out.set(name, g)
  }
  return [...out.values()].sort((a, b) => b.sections - a.sections)
}

// -> { counts: { discom, zones, circles, sections, meters } (null = the table has no such column),
//      consumers,
//      network: [{ discom, color, zones, circles, sections, consumers }]  one per DISCOM
//      zones:   [{ zone, discom, color, circles, sections }]               one per zone, or per circle when there are no zones
//      zoneLevel: 'zone' | 'circle' }
export async function getHomeNetwork() {
  const { totals, circles } = await call('/api/home/network')
  const discoms = groupBy(circles, 'discom')
  const color = new Map(discoms.map((d, i) => [d.name, DISCOM_COLORS[d.name] ?? AREA_COLORS[i] ?? AREA_OTHER]))
  const network = discoms.map((d) => ({ discom: d.name, color: color.get(d.name), zones: d.zoneSet.size, circles: d.circles, sections: d.sections, consumers: d.consumers }))

  const hasZones = circles.some((c) => c.zone)
  const zones = hasZones
    ? groupBy(circles, 'zone').map((z) => ({ zone: z.name, discom: z.discom, color: color.get(z.discom), circles: z.circles, sections: z.sections }))
    : circles.map((c) => ({ zone: c.circle, discom: c.discom || OTHER, color: color.get(c.discom || OTHER), circles: 1, sections: c.sections }))
        .sort((a, b) => b.sections - a.sections)

  return {
    counts: { discom: totals.discoms, zones: totals.zones, circles: totals.circles, sections: totals.sections, meters: totals.meters },
    consumers: totals.consumers,
    network,
    zones,
    zoneLevel: hasZones ? 'zone' : 'circle',
  }
}

// Meters that sent a load profile on each of the last `days` days up to yesterday, and on any of them.
// -> { days: [{ date: Date, value }] oldest first, seen }
export async function getHomeReporting(days = 14) {
  const body = await call(`/api/home/reporting?days=${days}&end=${yesterday()}`)
  return { days: body.days.map((d) => ({ date: new Date(`${d.date}T00:00:00`), value: d.meters })), seen: body.seen }
}

// Meters installed till the end of each of the last 12 months, with month-on-month growth.
// -> { column, months: [{ date, value, added, growth }] }; column is null when the master table has no install date
export async function getHomeGrowth(months = 12) {
  const body = await call(`/api/home/growth?months=${months}`)
  return {
    column: body.column,
    months: body.months.map((m, i, all) => {
      const prev = all[i - 1]
      return {
        date: new Date(`${m.month}T00:00:00`),
        value: m.total,
        added: prev ? m.added : null,
        growth: prev && prev.total ? (m.added / prev.total) * 100 : null,
      }
    }),
  }
}

// Active members yesterday. -> { date: 'YYYY-MM-DD', consumers }
export async function getHomeActive() {
  return call(`/api/home/active?date=${yesterday()}`)
}
