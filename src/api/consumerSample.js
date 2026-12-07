// SAMPLE ONLY, used while USE_BACKEND is false in src/config/api.js, so the page can be checked
// without the backend. Makes rows with exactly the columns of the Datvis consumer query
// (backend/queries/consumer.py): one row per meter per day that has events, newest first.
// Only account ID 123 or meter number 456 is found.

const DAY = 864e5

const SAMPLE_CONSUMER = {
  CIRCLE: 'BANGALORE SOUTH', DIVISION: 'HSR LAYOUT', SUBDIVISION: 'S13 ELECTRONIC CITY',
  CONSUMER_NAME: 'SAMPLE CONSUMER', RRNO: 'SAMPLE-RR-001', METER_SERIALNO: '456', ACCOUNT_ID: '123',
}

// from, to: 'YYYY-MM-DD' -> rows of CIRCLE ... ACCOUNT_ID, EVENT_DATE, FAILURE_CNT, RESTORE_CNT
export function sampleDailyEvents({ accountId, meterNo, from, to }) {
  if (accountId && accountId !== SAMPLE_CONSUMER.ACCOUNT_ID) return []
  if (meterNo && meterNo !== SAMPLE_CONSUMER.METER_SERIALNO) return []
  const rows = []
  for (let day = dayStart(to); day >= dayStart(from); day -= DAY) {
    const r = random(hash(`${SAMPLE_CONSUMER.METER_SERIALNO}:${isoDate(day)}`))
    const failures = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 6][Math.floor(r() * 12)]
    const restores = Math.max(0, failures - (r() < 0.12 ? 1 : 0))
    if (failures || restores) rows.push({ ...SAMPLE_CONSUMER, EVENT_DATE: isoDate(day), FAILURE_CNT: failures, RESTORE_CNT: restores })
  }
  return rows
}

const pad = (n) => String(n).padStart(2, '0')
const dayStart = (ymd) => new Date(`${ymd}T00:00:00`).getTime()
const isoDate = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

function hash(s) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

// Seeded random numbers (mulberry32), so a sample is the same every time.
function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
