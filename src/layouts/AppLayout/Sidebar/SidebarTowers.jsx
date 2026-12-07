// Picture in the empty part of the side menu, above the user's name. Faint, like a background image. Decoration only.
// Three designs to choose from; open the app with ?side=1, ?side=2 or ?side=3 to see each one.
// (After the choice, keep that one and delete the other two.)

// one lattice tower in a 100 x 200 box
function lattice() {
  const d = ['M50 6L46 20L42 90L18 200M50 6L54 20L58 90L82 200M46 20H54']
  for (let y = 20; y < 90; y += 14) {
    const l = (v) => 46 - ((v - 20) * 4) / 70, r = (v) => 54 + ((v - 20) * 4) / 70
    d.push(`M${l(y)} ${y}L${r(y + 14)} ${y + 14}M${r(y)} ${y}L${l(y + 14)} ${y + 14}`)
  }
  const ys = [90, 114, 140, 168, 200]
  for (let i = 0; i < ys.length - 1; i++) {
    const l = (v) => 42 - ((v - 90) * 24) / 110, r = (v) => 58 + ((v - 90) * 24) / 110
    const a = ys[i], b = ys[i + 1]
    d.push(`M${l(a)} ${a}L${r(b)} ${b}M${r(a)} ${a}L${l(b)} ${b}M${l(b)} ${b}H${r(b)}`)
  }
  for (const [y, half] of [[24, 24], [46, 33], [68, 27]]) d.push(`M${50 - half} ${y}H${50 + half}L57 ${y + 7}H43Z`)
  return d.join('')
}
const LATTICE = lattice()
// a solid tower outline (filled), same box
const SOLID = 'M50 4L55 22L57 88L84 200H70L54 120H46L30 200H16L43 88L45 22ZM18 24H82L60 33H40ZM12 48H88L62 57H38ZM20 70H80L60 78H40Z'

const which = () => {
  if (typeof location === 'undefined') return 1
  const n = Number(new URLSearchParams(location.search).get('side'))
  return [1, 2, 3].includes(n) ? n : 1
}

export default function SidebarTowers() {
  const v = which()
  return (
    <div className={`side-towers v${v}`} aria-hidden="true">
      {v === 1 ? <Receding /> : v === 2 ? <Network /> : <City />}
    </div>
  )
}

// 1. A line of towers running from the front left away to the right, over soft hills, with a city on the horizon.
function Receding() {
  const towers = [[-6, 30, 0.86], [92, 82, 0.5], [150, 110, 0.3], [188, 126, 0.18]] // x, y, size: smaller = further
  const tips = [[26, 31], [74, 31], [19, 55], [81, 55]]
  const at = ([x, y, s], [px, py]) => [x + px * s, y + py * s]
  const wires = tips.flatMap((p) => towers.slice(0, -1).map((t, i) => {
    const [x1, y1] = at(t, p), [x2, y2] = at(towers[i + 1], p)
    return `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 10 * t[2]} ${x2} ${y2}`
  }))
  return (
    <svg viewBox="0 0 240 210" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="sv1-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      {/* the city far away on the horizon */}
      <path d="M150 150V138h6v-8h5v8h4v-14h7v14h5v-6h6v6h4v-18h6v18h5v-9h6v9h7v-5h6v5h4v-12h6v12h4V150Z" className="sv-fill far" />
      <path d="M0 170C40 150 90 148 140 152S220 146 240 140V210H0Z" fill="url(#sv1-hill)" className="sv-hill" />
      <path d="M0 190C60 176 130 178 240 166V210H0Z" fill="url(#sv1-hill)" className="sv-hill" />
      {wires.map((d, i) => <path key={i} d={d} className="sv-line" />)}
      {towers.map(([x, y, s], i) => <path key={i} d={LATTICE} transform={`translate(${x} ${y}) scale(${s})`} className="sv-lattice" style={{ opacity: 1 - i * 0.18 }} />)}
    </svg>
  )
}

// 2. The grid as points and lines: substations joined by power lines, a bolt at the centre, points glowing softly.
function Network() {
  const n = [[30, 40], [80, 22], [140, 36], [205, 20], [56, 92], [118, 84], [180, 98], [24, 150], [92, 140], [150, 160], [214, 146], [70, 196], [130, 204], [196, 196]]
  const links = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 5], [3, 6], [4, 5], [5, 6], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 8], [8, 9], [9, 10], [7, 11], [8, 11], [8, 12], [9, 12], [9, 13], [10, 13], [11, 12], [12, 13]]
  return (
    <svg viewBox="0 0 240 216" preserveAspectRatio="xMidYMax meet">
      {links.map(([a, b], i) => <line key={i} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} className="sv-line" />)}
      {n.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 5 ? 0 : 3} className="sv-node" style={{ '--i': i }} />)}
      <circle cx="118" cy="84" r="17" className="sv-hub" />
      <path d="M121 72 111 87h7l-3 13 11-16h-7Z" className="sv-fill bolt" />
    </svg>
  )
}

// 3. A city skyline with lit windows, a power line passing over it on two solid towers.
function City() {
  const windows = []
  const blocks = [[8, 150, 26, 60], [38, 120, 22, 90], [64, 136, 30, 74], [98, 104, 20, 106], [122, 140, 28, 70], [154, 118, 24, 92], [182, 146, 22, 64], [208, 128, 26, 82]]
  blocks.forEach(([x, y, w], b) => {
    for (let yy = y + 8; yy < 200; yy += 10) for (let xx = x + 4; xx < x + w - 4; xx += 7) if ((xx * 7 + yy * 3 + b) % 5 < 2) windows.push([xx, yy])
  })
  return (
    <svg viewBox="0 0 240 210" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="sv3-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity=".05" /></linearGradient>
      </defs>
      <path d="M0 62Q60 84 120 70T240 58M0 72Q60 96 120 82T240 70M0 82Q60 106 120 94T240 80" className="sv-line" />
      <path d={SOLID} transform="translate(14 40) scale(.42)" className="sv-fill tower" />
      <path d={SOLID} transform="translate(176 34) scale(.38)" className="sv-fill tower" />
      {blocks.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill="url(#sv3-fade)" className="sv-block" />)}
      {windows.map(([x, y], i) => <rect key={i} x={x} y={y} width="3" height="4" rx=".6" className="sv-win" style={{ '--i': i % 9 }} />)}
    </svg>
  )
}
