// Raw WebGL: one program, one draw call of points. No library.
import { ESCOMS } from '@/config/escoms.js'
import { VERTEX_SHADER, FRAGMENT_SHADER } from './shaders.js'
import { buildPoints, flat } from './geometry.js'

const HOME = { yaw: 0.16, tilt: -0.66, zoom: 1 }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// el: element that receives drag and wheel. tags: one element per ESCOM (dot, pole, plate).
// Returns null when WebGL is not available.
export function createMap({ el, canvas, tags, colors, onMoved, onHot }) {
  const state = { wave: 9, dive: false, hot: 0, pinned: 0 }
  const still = document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null }
  gl.useProgram(prog)
  const data = buildPoints(still)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  ;[['p', 3, 0], ['a', 4, 12], ['zone', 1, 28], ['dist', 1, 32]].forEach(([n, size, off]) => {
    const l = gl.getAttribLocation(prog, n)
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 36, off)
  })
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
  const u = {}
  for (const n of ['rot', 'view', 'persp', 't', 'boot', 'px', 'hot', 'wave', 'lo', 'hi', 'line', 'glow', 'edge', 'tint']) u[n] = gl.getUniformLocation(prog, n)

  for (const n in colors) gl.uniform3fv(u[n], rgb(colors[n]))

  let w, h, dpr, mob, raf = 0, prev = 0, t = 0, dive = 1, shown = -1
  const cam = { ...HOME }, vel = { yaw: 0, tilt: 0 }
  const hqs = ESCOMS.map((q) => flat(q.at))

  function draw() {
    const yaw = cam.yaw + Math.sin(t * 0.16) * 0.07, zoom = cam.zoom * dive
    const c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(cam.tilt), st = Math.sin(cam.tilt)
    const m = [c, -s, 0, ct * s, ct * c, -st, st * s, st * c, ct] // Rx(tilt) * Rz(yaw)
    const scale = (mob ? Math.min(h * 0.35, w * 0.46) : Math.min(h * 0.46, w * 0.34)) * zoom
    const ox = mob ? w / 2 : Math.max(w * 0.335, 330), oy = mob ? h * 0.57 : h * 0.55
    const D = 3.4
    gl.uniform3fv(u.tint, rgb(ESCOMS[state.hot].tint))
    gl.uniformMatrix3fv(u.rot, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]])
    gl.uniform4f(u.view, (2 * scale) / w, (2 * scale) / h, (2 * ox) / w - 1, 1 - (2 * oy) / h)
    gl.uniform3f(u.persp, D, 0, 0)
    gl.uniform1f(u.t, t)
    gl.uniform1f(u.boot, still ? 9 : Math.max(0, t - 0.15))
    gl.uniform1f(u.px, dpr * (mob ? 0.75 : Math.max(0.85, h / 860)) * Math.sqrt(zoom))
    gl.uniform1f(u.hot, state.hot)
    if (shown !== state.hot) onHot(shown = state.hot)
    gl.uniform1f(u.wave, state.wave)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.POINTS, 0, data.length / 9)
    const at = (x, y, z) => {
      const X = m[0] * x + m[1] * y, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z, k = D / (D - Z)
      return [ox + X * k * scale, oy - Y * k * scale, Z]
    }
    hqs.forEach(([x, y], i) => {
      const tag = tags[i]
      if (!tag) return
      const [bx, by, bz] = at(x, y, 0), [tx, ty] = at(x, y, ESCOMS[i].rise)
      const [dot, pole, plate] = tag.children
      dot.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`
      pole.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px) rotate(${Math.atan2(tx - bx, by - ty).toFixed(4)}rad) scaleY(${Math.hypot(tx - bx, ty - by).toFixed(1)})`
      plate.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,-100%)`
      tag.style.zIndex = Math.round(50 + bz * 40)
      tag.classList.toggle('hot', state.hot === i)
      tag.classList.toggle('in', still || t > 1.2 + i * 0.18)
    })
  }
  const redraw = () => { if (still) draw() }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5)
    w = canvas.clientWidth; h = canvas.clientHeight; mob = innerWidth <= 900
    canvas.width = w * dpr; canvas.height = h * dpr
    gl.viewport(0, 0, canvas.width, canvas.height)
    if (still) { t = 1; draw() }
  }
  const limit = () => { cam.tilt = clamp(cam.tilt, -1.3, 0.15); cam.zoom = clamp(cam.zoom, 0.6, 2.6) }
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt
    if (!held.size) {
      const keep = Math.exp(-dt * 3.2) // a flick keeps turning, then settles
      cam.yaw += vel.yaw * dt; cam.tilt += vel.tilt * dt
      vel.yaw *= keep; vel.tilt *= keep; limit()
    }
    if (t > state.pinned) state.hot = Math.floor(t / 3) % ESCOMS.length
    state.wave += dt * 1.1
    dive += ((state.dive ? 1.7 : 1) - dive) * 0.025
    draw()
    raf = requestAnimationFrame(frame)
  }

  // One finger or mouse: rotate. Two fingers or wheel: zoom.
  const held = new Map()
  let gap = 0, last = 0
  const spread = () => { const [a, b] = [...held.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const changed = () => { limit(); onMoved(true); redraw() }
  const down = (e) => {
    if (e.target.closest('.tips button') || e.button > 0) return
    held.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0 })
    if (held.size === 2) gap = spread()
    vel.yaw = vel.tilt = 0; last = performance.now()
    el.classList.add('grab')
  }
  const move = (e) => {
    const p = held.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.travel += Math.abs(dx) + Math.abs(dy)
    p.x = e.clientX; p.y = e.clientY
    if (p.travel < 5) return // still a click, for example on a name plate
    if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId)
    if (held.size === 1) {
      const now = performance.now(), dt = Math.max(0.008, (now - last) / 1000); last = now
      cam.yaw += dx * 0.006; cam.tilt -= dy * 0.005
      vel.yaw = clamp((dx * 0.006) / dt, -5, 5); vel.tilt = clamp((-dy * 0.005) / dt, -3, 3)
    } else if (held.size === 2) {
      const g = spread(); if (gap) cam.zoom *= g / gap; gap = g
    }
    changed()
  }
  const up = (e) => {
    if (!held.delete(e.pointerId)) return
    if (performance.now() - last > 80) vel.yaw = vel.tilt = 0
    if (!held.size) el.classList.remove('grab')
  }
  const wheel = (e) => { e.preventDefault(); cam.zoom *= Math.exp(-e.deltaY * 0.0011); changed() }
  size()
  addEventListener('resize', size)
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  el.addEventListener('wheel', wheel, { passive: false })
  if (!still) raf = requestAnimationFrame((n) => { prev = n; frame(n) })

  return {
    pulse() { if (state.wave > 0.5) state.wave = 0 },
    dive(on) { state.dive = on },
    reset() { Object.assign(cam, HOME); vel.yaw = vel.tilt = 0; onMoved(false); redraw() },
    pick(i) { state.hot = i; state.pinned = t + 6; redraw() },
    destroy() {
      cancelAnimationFrame(raf); removeEventListener('resize', size)
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      gl.deleteBuffer(buf); gl.deleteProgram(prog)
    },
  }
}
