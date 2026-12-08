// Home page data.
// DISCOM, Zone, Circle, Section, total consumers and meters come from the database, with the Datvis queries
// (backend/queries/home.py, table KR_ACT_ADMIN_HIR): GET /api/home/network
// Monthly growth and meter installation below are still fixed figures (sample: true).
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

export async function getHomeCharts() {
  const { network: net, zones } = await getNetwork()
  return {
    sample: true, // the growth and installation figures only
    network: net,
    zones,
    // Smart meters installed till the end of each month, in lakh. Last 12 months.
    growth: monthlySeries([12.4, 13.1, 13.9, 14.6, 15.6, 16.5, 17.3, 18.4, 19.6, 20.5, 21.7, 22.9]),
    // Smart meter installation against the target, in lakh. Installed matches the growth trend's latest total.
    installation: {
      target: 30,
      parts: [
        { key: 'good', label: 'Installed', value: 22.9 },
        { key: 'warning', label: 'In progress', value: 3.4 },
        { key: 'muted', label: 'Yet to start', value: 3.7 },
      ],
    },
  }
}

// Attaches month dates (ending this month) and month-on-month growth to a list of totals.
function monthlySeries(totals) {
  const now = new Date()
  return totals.map((total, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (totals.length - 1 - i), 1)
    const prev = totals[i - 1]
    return {
      date,
      value: total,
      added: prev == null ? null : Math.round((total - prev) * 10) / 10,
      growth: prev == null ? null : ((total - prev) / prev) * 100,
    }
  })
}
