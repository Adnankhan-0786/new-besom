// Small line icons used across the app. 24px grid, stroke follows text colour.
const Svg = ({ children, size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

export const ICONS = {
  home: <Svg><path d="M3.5 10.5 12 4l8.5 6.5" /><path d="M5.5 9v10.5h13V9" /><path d="M10 19.5v-5h4v5" /></Svg>,
  menu: <Svg><path d="M4 7h16M4 12h16M4 17h16" /></Svg>,
  collapse: <Svg><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9 4.5v15M15.5 10l-2 2 2 2" /></Svg>,
  logout: <Svg><path d="M14 4.5h4.5v15H14" /><path d="M10 8l-4 4 4 4M6 12h10" /></Svg>,
  chevron: <Svg size={14}><path d="m9 6 6 6-6 6" /></Svg>,
  zone: <Svg><path d="M4 6.5 9 4l6 2.5L20 4v13.5L15 20l-6-2.5L4 20Z" /><path d="M9 4v13.5M15 6.5V20" /></Svg>,
  circle: <Svg><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></Svg>,
  section: <Svg><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></Svg>,
  consumers: <Svg><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><circle cx="17" cy="9.5" r="2.3" /><path d="M16.5 14.6c2 .2 3.5 1.5 4 4.4" /></Svg>,
  trend: <Svg><path d="M3.5 17.5 9 12l4 4 7.5-8" /><path d="M15 8h5.5v5.5" /></Svg>,
  building: <Svg><path d="M4.5 20V6.5L12 3.5l7.5 3V20" /><path d="M3 20h18M9 20v-4h6v4M8.5 9h.01M12 9h.01M15.5 9h.01M8.5 12.5h.01M12 12.5h.01M15.5 12.5h.01" /></Svg>,
  search: <Svg><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Svg>,
  idcard: <Svg><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><circle cx="9" cy="11" r="2" /><path d="M6 15.5c.5-1.3 1.6-2 3-2s2.5.7 3 2M14.5 10h3M14.5 13h3" /></Svg>,
  meter: <Svg><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><rect x="8" y="6.5" width="8" height="4" rx="1" /><path d="M9 14.5h.01M12 14.5h.01M15 14.5h.01M10 17.5h4" /></Svg>,
  calendar: <Svg><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></Svg>,
  powerOff: <Svg><path d="M13 3.5 6.5 13H12l-1 7.5L17.5 11H12Z" /><path d="M4 4l16 16" /></Svg>,
  power: <Svg><path d="M13 3.5 6.5 13H12l-1 7.5L17.5 11H12Z" /></Svg>,
  gauge: <Svg><path d="M4.5 16a7.5 7.5 0 1 1 15 0" /><path d="m12 16 3.5-4.5M7 16h.01M17 16h.01" /></Svg>,
  pin: <Svg><path d="M12 20.5s6-5.4 6-10.5a6 6 0 0 0-12 0c0 5.1 6 10.5 6 10.5Z" /><circle cx="12" cy="10" r="2.2" /></Svg>,
  pulse: <Svg><path d="M3.5 12h4l2-5 4 10 2-5h5" /></Svg>,
  // office levels of the network: circle = a wide area, division = a main office, subdivision = a local office
  areaCircle: <Svg><circle cx="12" cy="12" r="8.5" strokeDasharray="2.6 2.4" /><path d="M12 16.5s3.2-2.9 3.2-5.6a3.2 3.2 0 0 0-6.4 0c0 2.7 3.2 5.6 3.2 5.6Z" /><circle cx="12" cy="10.9" r="1.1" /></Svg>,
  officeDivision: <Svg><path d="M6 20.5V5.5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 5.5v15" /><path d="M3.5 20.5h17M10 20.5v-3.5h4v3.5M9.5 7.5h1M13.5 7.5h1M9.5 10.5h1M13.5 10.5h1M9.5 13.5h1M13.5 13.5h1" /></Svg>,
  officeSub: <Svg><path d="M4.5 20.5v-8L11 8l6.5 4.5v8" /><path d="M3 20.5h17M9.3 20.5v-4.5h3.4v4.5" /><path d="M17.5 12.5V3.5l3.5 1.4-3.5 1.4" /></Svg>,
  // Demand: a demand line crossing the dashed contract line. Load: bars with an average line.
  demand: <Svg><path d="M3.5 18.5 8 13l3.5 3 4-8 5 4.5" /><path d="M3.5 9.5h17" strokeDasharray="2.5 2.5" /></Svg>,
  load: <Svg><path d="M5 20V13M9.5 20V8M14 20v-9M18.5 20V5" /><path d="M3.5 11h17" strokeDasharray="2.5 2.5" /></Svg>,
  layers: <Svg><path d="M12 4 3.5 8.5 12 13l8.5-4.5Z" /><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" /></Svg>,
  spark: <Svg><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M6 18l2.6-2.6M15.4 8.6 18 6" /></Svg>,
  flow: <Svg><path d="M4 5h6M14 5h6M4 19h9M17 19h3" /><path d="M7 5c0 7 3 7 3 14M17 5c0 7-2 7-2 14" /></Svg>,
  copy: <Svg size={16}><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></Svg>,
  check: <Svg size={16}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>,
  active: <Svg><path d="M3.5 12h4l2-5 4 10 2-5h5" /></Svg>,
}
