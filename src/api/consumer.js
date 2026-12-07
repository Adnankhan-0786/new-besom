// Consumer page data: the Datvis consumer query (backend/queries/consumer.py).
// It gives one row per meter per day that has events:
//   CIRCLE, DIVISION, SUBDIVISION, CONSUMER_NAME, RRNO, METER_SERIALNO, ACCOUNT_ID,
//   EVENT_DATE, FAILURE_CNT, RESTORE_CNT
// Every figure on the page is worked out below from these rows and nothing else.

import { USE_BACKEND } from '@/config/api.js' // the one switch: backend or browser sample (src/config/api.js)

const DAY = 864e5
const dayStart = (ymd) => new Date(`${ymd}T00:00:00`).getTime()

// { accountId, meterNo, from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }
// -> the page data, or null when the query returns no rows (like "No records found" in Datvis).
// Throws an Error with a message fit to show when the search is not allowed or the server fails.
export async function getConsumerAnalysis(query) {
  const body = USE_BACKEND ? await fromBackend(query) : await fromSample(query)
  return body.rows.length ? toPage(body, query) : null
}

// The same checks the backend makes (backend/routers/consumer.py), with the same messages.
const ID_PATTERN = /^[A-Za-z0-9/-]{1,30}$/
async function fromSample({ accountId, meterNo, from, to }) {
  await new Promise((r) => setTimeout(r, 450)) // feels like a real request
  const account = accountId.trim().toUpperCase()
  const meter = meterNo.trim().toUpperCase()
  if (account && !ID_PATTERN.test(account)) throw new Error('Account ID can have only letters, digits, - and /.')
  if (meter && !ID_PATTERN.test(meter)) throw new Error('Meter Sr. No. can have only letters, digits, - and /.')
  if (dayStart(to) > Date.now()) throw new Error('The To date cannot be in the future.')
  if ((dayStart(to) - dayStart(from)) / DAY >= 366) throw new Error('Choose a period of at most 366 days.')
  const { sampleDailyEvents } = await import('./consumerSample.js') // loaded only in browser-sample mode
  return { sample: true, truncated: false, rows: sampleDailyEvents({ accountId: account, meterNo: meter, from, to }) }
}

async function fromBackend({ accountId, meterNo, from, to }) {
  const q = new URLSearchParams({ from_date: from, to_date: to })
  if (accountId.trim()) q.set('account_id', accountId.trim())
  if (meterNo.trim()) q.set('meter_no', meterNo.trim())

  let res
  try {
    res = await fetch(`/api/consumer/timeline?${q}`)
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) {
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : 'Could not reach the server. Check that the backend is running.')
  }
  return body
}

// Query rows -> what the page shows.
function toPage({ rows, sample, truncated }, query) {
  const first = rows[0]
  const from = dayStart(query.from)
  const last = dayStart(query.to)

  // A day with no row had no events. Several meters on one account are added up per day.
  const byDay = new Map()
  for (let d = from; d <= last; d += DAY) byDay.set(d, { day: d, failures: 0, restorations: 0 })
  for (const r of rows) {
    const d = byDay.get(dayStart(r.EVENT_DATE))
    if (d) { d.failures += Number(r.FAILURE_CNT) || 0; d.restorations += Number(r.RESTORE_CNT) || 0 }
  }
  const days = [...byDay.values()]
  const failures = days.reduce((t, d) => t + d.failures, 0)
  const restorations = days.reduce((t, d) => t + d.restorations, 0)
  const peak = days.reduce((a, d) => (d.failures > a.failures ? d : a), days[0])

  return {
    sample,
    truncated,
    profile: {
      name: first.CONSUMER_NAME, accountId: first.ACCOUNT_ID, meterNo: first.METER_SERIALNO, rrNo: first.RRNO,
      circle: first.CIRCLE, division: first.DIVISION, subdivision: first.SUBDIVISION,
    },
    meters: [...new Set(rows.map((r) => r.METER_SERIALNO))],
    from,
    to: last + DAY, // end of the last day
    days,
    records: rows.map((r) => ({
      day: dayStart(r.EVENT_DATE), failures: Number(r.FAILURE_CNT) || 0, restorations: Number(r.RESTORE_CNT) || 0,
      division: r.DIVISION, subdivision: r.SUBDIVISION, meterNo: r.METER_SERIALNO,
    })),
    summary: {
      failures,
      restorations,
      restoreRate: failures ? (restorations / failures) * 100 : null,
      eventDays: days.filter((d) => d.failures > 0).length,
      totalDays: days.length,
      peak: peak.failures ? peak : null,
      perDay: failures / days.length,
    },
  }
}
