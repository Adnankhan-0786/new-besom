// Home page data.
// DISCOM, Zone, Circle, Section, total consumers and meters come from the database, with the Datvis queries
// (backend/queries/home.py, table KR_ACT_ADMIN_HIR): GET /api/home/network
// Monthly growth and meter installation: GET /api/home/growth (installation date in KR_CONSUMER_MTR_MASTER).
import { call, kept } from '@/api/area.js'
import { DISCOM_COLORS } from '@/config/chartColors.js'

// The DISCOM's own name when the table writes it differently ("BESCOM LTD", "bescom") so it keeps its colour.
const discomName = (v) => {
  const up = String(v ?? '').toUpperCase()
  return Object.keys(DISCOM_COLORS).find((k) => up.includes(k)) || String(v ?? 'Other')
}

const HOUR = 3600e3
// One request for both the KPIs and the charts, kept in the browser for an hour (the server keeps it 6 hours).
function getNetwork() {
  return kept('/api/home/network', HOUR).then((body) => {
    const byDiscom = new Map()
    const zones = []
    for (const r of body.rows) {
      const discom = discomName(r.discom)
      const d = byDiscom.get(discom) || { discom, zones: new Set(), circles: 0, sections: 0 }
      if (r.zone != null) {
        d.zones.add(r.zone)
        zones.push({ zone: r.zone, discom, circles: r.circles, sections: r.sections })
      }
      d.circles += r.circles
      d.sections += r.sections
      byDiscom.set(discom, d)
    }
    return {
      totals: body.totals,
      circles: body.circles || [],
      network: [...byDiscom.values()].map((d) => ({ ...d, zones: d.zones.size })).sort((a, b) => b.sections - a.sections),
      zones,
    }
  })
}

export async function getHomeKpis() {
  const { totals: t } = await getNetwork()
  return [
    { id: 'discom', label: 'DISCOMs', value: t.discoms },
    { id: 'zone', label: 'Zones', value: t.zones },
    { id: 'circle', label: 'Circles', value: t.circles },
    { id: 'section', label: 'Sections', value: t.sections },
    { id: 'consumers', label: 'Total consumers', value: t.consumers },
    { id: 'active', label: 'Active members', value: t.meters }, // as Datvis: meters in the consumer master table
  ]
}

// The four Home charts. Growth and installation figures come from GET /api/home/growth (a light request):
// meters installed per month if the consumer master table has an installation date, and METER_TARGET from
// backend/.env. If that request fails, the other charts still show.
export async function getHomeCharts() {
  const [{ network: net, zones, totals, circles }, g] = await Promise.all([
    getNetwork(),
    kept('/api/home/growth', HOUR).catch((e) => ({ error: e.message })),
  ])
  return {
    network: net,
    zones,
    growth: g.months?.length ? { kind: 'monthly', series: monthlySeries(g.months) } : null,
    installation: { installed: totals.meters, consumers: totals.consumers, circles, target: g.target ?? null },
  }
}

// Used by the growth card when there are no monthly figures: meters that sent readings (load profile) on each
// of the last 7 days, from GET /api/home/reporting (kept on the server for 3 hours, so the big table is read
// rarely). The latest days not loaded yet (0 meters) are left out.
// -> { kind: 'daily', series: [{ date, value, added, growth }] }
export async function getDailyReporting() {
  const { days } = await kept('/api/home/reporting?days=7', HOUR)
  let end = days.length
  while (end > 0 && !days[end - 1].meters) end--
  const shown = days.slice(0, end)
  if (!shown.length) throw new Error('No meter readings in the database for the last 7 days.')
  return {
    kind: 'daily',
    series: shown.map((d, i) => {
      const [y, m, dd] = d.date.split('-').map(Number)
      const prev = shown[i - 1]?.meters
      return { date: new Date(y, m - 1, dd), value: d.meters, added: prev == null ? null : d.meters - prev, growth: prev ? ((d.meters - prev) / prev) * 100 : null }
    }),
  }
}

// [{ month: 'YYYY-MM', added, total }] -> [{ date, value, added, growth }], value = meters installed till month end
function monthlySeries(months) {
  return months.map((m, i) => {
    const [y, mo] = m.month.split('-').map(Number)
    const prev = months[i - 1]?.total
    return {
      date: new Date(y, mo - 1, 1),
      value: m.total,
      added: i ? m.added : null,
      growth: i && prev ? (m.added / prev) * 100 : null,
    }
  })
}
