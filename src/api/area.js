// Demand and Load pages: the two Datvis area queries, for one date, run for the chosen date and the day before
// (the day before only to show the change). Every figure on the pages is worked out here from the query rows.
//   Demand (query 5): CIRCLE, DIVISION, SUBDIVISION, DAYPROFILE_DATE, CNT = meters whose highest demand
//                     that day was above their contract demand
//   Load   (query 6): CIRCLE, DIVISION, SUBDIVISION, DAYPROFILE_DATE, CNT = meters, TOT_CONS = total consumption
import { AREA_COLORS, AREA_OTHER } from '@/config/chartColors.js'

const DAY = 864e5
const pad = (n) => String(n).padStart(2, '0')
export const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const dayBefore = (date) => ymd(new Date(`${date}T00:00:00`).getTime() - DAY)

// ---------- the Circle / Division / Subdivision lists for the filters ----------
// -> [{ circle, divisions: [{ division, subdivisions: [] }] }]
export async function getHierarchy() {
  const body = await kept('/api/hierarchy', HOURS)
  const tree = new Map()
  for (const r of body.rows) {
    if (!tree.has(r.CIRCLE)) tree.set(r.CIRCLE, new Map())
    const divs = tree.get(r.CIRCLE)
    if (!divs.has(r.DIVISION)) divs.set(r.DIVISION, [])
    divs.get(r.DIVISION).push(r.SUBDIVISION)
  }
  return [...tree].map(([circle, divs]) => ({ circle, divisions: [...divs].map(([division, subdivisions]) => ({ division, subdivisions })) }))
}

// The charts compare one level below what was chosen: circles when all circles are chosen, a circle's
// divisions when one circle is chosen, a division's subdivisions when one division is chosen.
// Each group keeps its colour by its place in the full list, never by its rank.
export const LEVELS = ['circle', 'division', 'subdivision']
const LEVEL_NAMES = ['Circle', 'Division', 'Subdivision']
function grouping(hierarchy, f) {
  const c = hierarchy.find((h) => h.circle === f.circle)
  const d = c?.divisions.find((x) => x.division === f.division)
  const level = d ? 2 : c ? 1 : 0
  const order = d ? d.subdivisions : c ? c.divisions.map((x) => x.division) : hierarchy.map((h) => h.circle)
  // More areas than colours (e.g. every circle of Karnataka): fit() gives the colours to the biggest ones in this
  // result, in list order, and the rest share the grey "Other" colour. Otherwise colour = place in the list.
  let picked = null
  const color = (name) => {
    if (picked) return picked.get(name) ?? AREA_OTHER
    const i = order.indexOf(name); return i >= 0 && i < AREA_COLORS.length ? AREA_COLORS[i] : AREA_OTHER
  }
  const fit = (totals) => { // totals: Map name -> value
    if (order.length <= AREA_COLORS.length) return
    const top = new Set([...totals].sort((a, b) => b[1] - a[1]).slice(0, AREA_COLORS.length - 1).map(([n]) => n))
    picked = new Map(order.filter((n) => top.has(n)).map((n, i) => [n, AREA_COLORS[i]]))
  }
  return { level, key: LEVELS[level], name: LEVEL_NAMES[level], names: LEVEL_NAMES.slice(level), order, color, fit }
}
const totalsBy = (rows, g, field) => { const m = new Map(); for (const r of rows) { const k = r[g.key.toUpperCase()]; m.set(k, (m.get(k) || 0) + r[field]) } return m }

// one row per subdivision: a day loaded with both year spellings (0026 and 2026) can come back twice
function merge(rows) {
  const out = new Map()
  for (const r of rows) {
    const k = key(r), m = out.get(k)
    if (!m) { out.set(k, { ...r }); continue }
    m.CNT += r.CNT
    if (r.TOT_CONS != null) m.TOT_CONS = (m.TOT_CONS || 0) + r.TOT_CONS
  }
  return [...out.values()]
}

// how many subdivisions the filters cover (to say "4 of 12 subdivisions")
const coverage = (hierarchy, { circle, division, subdivision }) => {
  let n = 0
  for (const c of hierarchy) {
    if (circle && c.circle !== circle) continue
    for (const d of c.divisions) {
      if (division && d.division !== division) continue
      n += subdivision ? d.subdivisions.filter((s) => s === subdivision).length : d.subdivisions.length
    }
  }
  return n
}

// ---------- fetching ----------
export async function rowsFor(kind, filters, date) {
  const q = new URLSearchParams({ date })
  for (const k of ['circle', 'division', 'subdivision']) if (filters[k]) q.set(k, filters[k])
  const body = await call(`/api/${kind}/daily?${q}`)
  return { rows: merge(body.rows) }
}

// GET a backend URL. The same URL asked for again while it is still on its way (the drawing at the top and an
// Analyse for the same day) shares the one request, so the server and the database answer it once.
const inFlight = new Map()
export function call(url) {
  if (!inFlight.has(url)) inFlight.set(url, fetchJson(url).finally(() => inFlight.delete(url)))
  return inFlight.get(url)
}

// GET for figures that change rarely (the area list, the Home network): the answer is kept in the browser for
// `ms`, so going back to a page shows it at once without asking the server again. A failed answer is not kept.
const HOURS = 3 * 3600e3
const keptAnswers = new Map()
export function kept(url, ms) {
  const hit = keptAnswers.get(url)
  if (hit && Date.now() - hit.at < ms) return hit.answer
  const answer = call(url).catch((e) => { keptAnswers.delete(url); throw e })
  keptAnswers.set(url, { at: Date.now(), answer })
  return answer
}

async function fetchJson(url) {
  let res
  try { res = await fetch(url) } catch { throw new Error('Could not reach the server. Check that the backend is running.') }
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) {
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : 'Could not reach the server. Check that the backend is running.')
  }
  return body
}

function check(date) {
  if (!date) throw new Error('Choose a date.')
  if (new Date(`${date}T00:00:00`).getTime() > Date.now()) throw new Error('The date cannot be in the future.')
}

const key = (r) => `${r.CIRCLE}|${r.DIVISION}|${r.SUBDIVISION}`

// ---------- Demand ----------
// { circle, division, subdivision, date } -> page data. rows empty = no meter went over its contract demand.
export async function getDemandAnalysis(query, hierarchy) {
  check(query.date)
  const prevDate = dayBefore(query.date)
  const [now, before] = await Promise.all([rowsFor('demand', query, query.date), rowsFor('demand', query, prevDate)])
  const g = grouping(hierarchy, query)
  g.fit(totalsBy(now.rows, g, 'CNT'))

  const prevBy = new Map(before.rows.map((r) => [key(r), r.CNT]))
  const nowBy = new Map(now.rows.map((r) => [key(r), r]))
  // every subdivision seen on either day, so a drop to zero shows too
  const all = new Map([...before.rows, ...now.rows].map((r) => [key(r), r]))
  const subdivisions = [...all].map(([k, r]) => {
    const cnt = nowBy.get(k)?.CNT ?? 0
    const prev = prevBy.get(k) ?? 0
    const row = { circle: r.CIRCLE, division: r.DIVISION, subdivision: r.SUBDIVISION, cnt, prev, change: cnt - prev }
    return { ...row, group: row[g.key], color: g.color(row[g.key]) }
  }).sort((a, b) => b.cnt - a.cnt || b.prev - a.prev || a.subdivision.localeCompare(b.subdivision))

  const today = subdivisions.filter((s) => s.cnt > 0)
  const total = today.reduce((t, s) => t + s.cnt, 0)
  const prevTotal = subdivisions.reduce((t, s) => t + s.prev, 0)

  return {
    date: query.date,
    prevDate,
    filters: query,
    subdivisions,
    groupBy: g,
    tree: toTree(today, 'cnt', g),
    summary: {
      total,
      prevTotal,
      subdivisions: today.length,
      covered: coverage(hierarchy, query),
      divisions: new Set(today.map((s) => `${s.circle}|${s.division}`)).size,
      circles: new Set(today.map((s) => s.circle)).size,
      top: today[0] || null,
      fresh: today.filter((s) => s.prev === 0).length, // over the limit today but not the day before
      cleared: subdivisions.filter((s) => s.cnt === 0).length, // over the day before, not today
    },
  }
}

// ---------- Load utilisation ----------
export async function getLoadAnalysis(query, hierarchy) {
  check(query.date)
  const prevDate = dayBefore(query.date)
  const [now, before] = await Promise.all([rowsFor('load', query, query.date), rowsFor('load', query, prevDate)])
  if (!now.rows.length) return null
  const g = grouping(hierarchy, query)
  g.fit(totalsBy(now.rows, g, 'TOT_CONS'))
  const prevBy = new Map(before.rows.map((r) => [key(r), r]))

  const subdivisions = now.rows.map((r) => {
    const p = prevBy.get(key(r))
    const avg = r.TOT_CONS / r.CNT
    const group = { circle: r.CIRCLE, division: r.DIVISION, subdivision: r.SUBDIVISION }[g.key]
    return {
      circle: r.CIRCLE, division: r.DIVISION, subdivision: r.SUBDIVISION, group, color: g.color(group),
      meters: r.CNT, cons: r.TOT_CONS, avg, // CNT = COUNT(ACCOUNT_ID), shown as "consumers" (as in Datvis); TOT_CONS unit not confirmed yet (Datvis says kWh), so no unit is shown
      prevCons: p ? p.TOT_CONS : null,
      change: p && p.TOT_CONS ? ((r.TOT_CONS - p.TOT_CONS) / p.TOT_CONS) * 100 : null,
    }
  }).sort((a, b) => b.cons - a.cons)

  const sum = (rows, f) => rows.reduce((t, r) => t + f(r), 0)
  const cons = sum(subdivisions, (s) => s.cons)
  const meters = sum(subdivisions, (s) => s.meters)
  const prevCons = before.rows.length ? sum(before.rows, (r) => r.TOT_CONS) : null
  const prevMeters = before.rows.length ? sum(before.rows, (r) => r.CNT) : null

  // one entry per group (circle, division or subdivision, see grouping), in list order
  const groups = [...new Set(subdivisions.map((s) => s.group))].map((name) => {
    const rows = subdivisions.filter((s) => s.group === name)
    return { name, color: g.color(name), meters: sum(rows, (s) => s.meters), cons: sum(rows, (s) => s.cons) }
  }).sort((a, b) => g.order.indexOf(a.name) - g.order.indexOf(b.name))

  const byAvg = [...subdivisions].sort((a, b) => b.avg - a.avg)
  return {
    date: query.date,
    prevDate,
    filters: query,
    subdivisions,
    groups,
    groupBy: g,
    tree: toTree(subdivisions, 'cons', g),
    summary: {
      cons, prevCons,
      meters, prevMeters,
      avg: cons / meters,
      prevAvg: prevCons != null && prevMeters ? prevCons / prevMeters : null,
      subdivisions: subdivisions.length,
      covered: coverage(hierarchy, query),
      top: subdivisions[0],
      topAvg: byAvg[0],
    },
  }
}

// subdivision rows -> a tree from the group level down to subdivisions, each node with the sum of `field`,
// biggest first: [{ name, color, value, children: [...] }]; a subdivision is a leaf { name, value, row }
function toTree(rows, field, g) {
  const levels = LEVELS.slice(g.level)
  const build = (list, depth) => {
    const key = levels[depth]
    if (depth === levels.length - 1) return list.map((r) => ({ name: r[key], value: r[field], row: r, color: r.color })).sort((a, b) => b.value - a.value)
    const by = new Map()
    for (const r of list) { if (!by.has(r[key])) by.set(r[key], []); by.get(r[key]).push(r) }
    return [...by].map(([name, part]) => {
      const children = build(part, depth + 1)
      return { name, color: part[0].color, value: children.reduce((t, c) => t + c.value, 0), children }
    }).sort((a, b) => b.value - a.value)
  }
  return build(rows, 0)
}
