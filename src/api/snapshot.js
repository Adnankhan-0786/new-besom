// Small figures for the drawings at the top of the search panels, so each drawing shows real numbers
// before any search. If a request fails, the page keeps the drawing as plain decoration.
//   Demand:   GET /api/demand/trend     (query 5 over all circles, one total per day)
//   Load:     GET /api/load/daily       (query 6 over all circles, the same request the page makes)
//   Consumer: GET /api/consumer/network (failures and restorations over all consumers on one day)
import { call, rowsFor, ymd } from '@/api/area.js'

const DAY = 864e5
const yesterday = () => ymd(Date.now() - DAY)

// Demand: meters over contract demand in all circles, for each of the last 7 days up to yesterday (oldest first).
// -> { days: [{ date, total }] }
export async function getDemandTrend() {
  return call(`/api/demand/trend?days=7&end=${yesterday()}`)
}

// Load: yesterday's consumption per consumer in each circle, and the average over all circles.
// -> { date, avg, circles: [{ name, avg, cons, meters }] } (in the order the rows came)
export async function getLoadSnapshot() {
  const date = yesterday()
  const { rows } = await rowsFor('load', {}, date)
  const by = new Map()
  for (const r of rows) {
    const c = by.get(r.CIRCLE) || { name: r.CIRCLE, cons: 0, meters: 0 }
    c.cons += r.TOT_CONS; c.meters += r.CNT
    by.set(r.CIRCLE, c)
  }
  const circles = [...by.values()].map((c) => ({ ...c, avg: c.cons / c.meters }))
  const cons = circles.reduce((t, c) => t + c.cons, 0)
  const meters = circles.reduce((t, c) => t + c.meters, 0)
  return { date, avg: meters ? cons / meters : 0, circles }
}

// Consumer: power failures and restorations over all consumers yesterday.
// -> { date, failures, restored }
export async function getNetworkEvents() {
  return call(`/api/consumer/network?date=${yesterday()}`)
}
