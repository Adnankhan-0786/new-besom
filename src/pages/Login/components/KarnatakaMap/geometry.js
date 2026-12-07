import { ESCOMS } from '@/config/escoms.js'
import { OUTLINE, CITIES, LINES } from './mapData.js'

const CX = 76.2, CY = 14.95
// Longitude and latitude to map units.
export const flat = ([lon, lat]) => [(lon - CX) * 0.966 / 3.4, (lat - CY) / 3.4]

function inside(x, y) {
  let hit = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i], [xj, yj] = OUTLINE[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

// One flat array of points, 9 numbers each: x, y, z, kind, seed, size, extra, zone, distance from Bengaluru.
export function buildPoints(lite) {
  let seed = 11
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out = []
  const hub = flat(ESCOMS[0].at)
  const add = (lon, lat, z, kind, sd, size, extra, zone = -1) => {
    const [x, y] = flat([lon, lat])
    out.push(x, y, z, kind, sd, size, extra, zone, Math.hypot(x - hub[0], y - hub[1]))
  }
  const zoneOf = (x, y) => {
    let best = 9, z = 0
    for (const c of CITIES) { const d = Math.hypot(c[0] - x, c[1] - y); if (d < best) { best = d; z = c[3] } }
    return z
  }
  const base = lite ? 2600 : 5200
  for (let i = 0; i < base; ) {
    const x = 74 + R() * 4.65, y = 11.55 + R() * 6.95
    if (inside(x, y)) { add(x, y, 0, 0, R(), 1.6 + R() * 1.5, R() * 0.35, zoneOf(x, y)); i++ }
  }
  for (const [cx, cy, w, z] of CITIES) {
    add(cx, cy, 0, 0, R(), 12 + w * 2.6, 0.75, z)
    for (let i = 0; i < w * (lite ? 40 : 85); i++) {
      const r = Math.pow(R(), 1.9) * (0.2 + w * 0.05), th = R() * 6.283
      const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r
      if (inside(x, y)) add(x, y, 0, 0, R(), 1.7 + R() * 2.2, 0.45 + R() * 0.55, z)
    }
  }
  OUTLINE.forEach(([x, y], i) => {
    const [u, v] = OUTLINE[(i + 1) % OUTLINE.length]
    const n = Math.ceil(Math.hypot(u - x, v - y) / 0.025)
    for (let k = 0; k < n; k++) add(x + ((u - x) * k) / n, y + ((v - y) * k) / n, 0, 1, R(), 2.3, 0)
  })
  for (const [a, b] of LINES) {
    const p = CITIES[a], q = CITIES[b], len = Math.hypot(p[0] - q[0], p[1] - q[1]), s = R()
    const n = Math.ceil(len * 70)
    for (let k = 0; k <= n; k++) {
      const f = k / n
      add(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.sin(f * Math.PI) * len * 0.085, 2, s, 2.6, f)
    }
  }
  return new Float32Array(out)
}
