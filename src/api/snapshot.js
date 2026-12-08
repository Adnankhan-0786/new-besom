// Small figures for the drawings at the top of the search panels, so each drawing shows real numbers
// from the database before any search.
//   Demand:   GET /api/demand/trend     (query 5 over all circles, one total per day)
//   Load:     GET /api/load/daily       (query 6 over all circles, the same request the page makes)
//   Consumer: GET /api/consumer/network (failures and restorations over all consumers on one day)
// Readings are loaded into the database a day or more late, so yesterday can still be empty. Then the
// latest day that has data (within the last week) is shown, with its date. If none has data, or the
// request fails, the function returns null and the page draws the picture without any numbers.
import { call, rowsFor, ymd } from '@/api/area.js'

const DAY = 864e5
const LOOK_BACK = 7 // days to go back for a day with data
const daysAgo = (n) => ymd(Date.now() - n * DAY)

// Demand: meters over contract demand in all circles, for the 7 latest days that have readings (oldest first).
// A day with 0 meters over the limit over the whole network means its readings are not loaded yet, so it is left out.
// -> { days: [{ date, total }] } or null
export async function getDemandTrend() {
  const { days } = await call(`/api/demand/trend?days=${7 + LOOK_BACK}&end=${daysAgo(1)}`)
  const loaded = days.filter((d) => d.total > 0).slice(-7)
  return loaded.length >= 2 ? { days: loaded } : null
}

// Load: consumption per consumer in each circle on the latest day with readings, and the average over all circles.
// -> { date, avg, circles: [{ name, avg, cons, meters }] } (highest use per consumer first) or null
export async function getLoadSnapshot() {
  for (let n = 1; n <= LOOK_BACK; n++) {
    const date = daysAgo(n)
    const { rows } = await rowsFor('load', {}, date)
    const by = new Map()
    for (const r of rows) {
      const c = by.get(r.CIRCLE) || { name: r.CIRCLE, cons: 0, meters: 0 }
      c.cons += Number(r.TOT_CONS) || 0
      c.meters += Number(r.CNT) || 0
      by.set(r.CIRCLE, c)
    }
    const circles = [...by.values()].filter((c) => c.meters > 0).map((c) => ({ ...c, avg: c.cons / c.meters }))
    if (!circles.length) continue
    const cons = circles.reduce((t, c) => t + c.cons, 0)
    const meters = circles.reduce((t, c) => t + c.meters, 0)
    return { date, avg: cons / meters, circles: circles.sort((a, b) => b.avg - a.avg) }
  }
  return null
}

// Consumer: power failures and restorations over all consumers on the latest day with events.
// -> { date, failures, restored } or null
export async function getNetworkEvents() {
  for (let n = 1; n <= LOOK_BACK; n++) {
    const day = await call(`/api/consumer/network?date=${daysAgo(n)}`)
    if (day.failures + day.restored > 0) return day
  }
  return null
}
