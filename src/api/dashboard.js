// Home page data.
// DISCOM, Zone, Circle, Section, total consumers and meters come from the database, with the Datvis queries
// (backend/queries/home.py, table KR_ACT_ADMIN_HIR): GET /api/home/network
// Monthly growth and meter installation: GET /api/home/growth (installation date in KR_CONSUMER_MTR_MASTER).
import { call } from '@/api/area.js'
import { DISCOM_COLORS } from '@/config/chartColors.js'

// The DISCOM's own name when the table writes it differently ("BESCOM LTD", "bescom") so it keeps its colour.
const discomName = (v) => {
  const up = String(v ?? '').toUpperCase()
  return Object.keys(DISCOM_COLORS).find((k) => up.includes(k)) || String(v ?? 'Other')
}

let network = null // one request for both the KPIs and the charts
function getNetwork() {
  network ||= call('/api/home/network').then((body) => {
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
      network: [...byDiscom.values()].map((d) => ({ ...d, zones: d.zones.size })).sort((a, b) => b.sections - a.sections),
      zones,
    }
  }).catch((e) => { network = null; throw e })
  return network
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

// Monthly growth: smart meters installed per month, from the installation date in KR_CONSUMER_MTR_MASTER
// (GET /api/home/growth). Meter installation: all meters in that table against METER_TARGET from backend/.env.
// If the growth request fails, the other charts still show and these two say why.
export async function getHomeCharts() {
  const [{ network: net, zones, totals }, g] = await Promise.all([
    getNetwork(),
    call('/api/home/growth').catch((e) => ({ error: e.message })),
  ])
  const growth = g.months?.length ? monthlySeries(g.months) : null
  return {
    network: net,
    zones,
    growth,
    growthNote: g.error || (g.column === null ? 'The consumer master table has no installation date column, so the monthly growth cannot be worked out.' : null),
    installation: { installed: totals.meters, target: g.target ?? null },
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
