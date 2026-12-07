// Home page data. Replace each function body with a fetch once the database is connected.
// Everything marked `sample: true` is placeholder data, and the page labels it so.

export async function getHomeKpis() {
  return [
    { id: 'discom', label: 'DISCOMs', value: 5 },
    { id: 'zone', label: 'Zones', value: 11 },
    { id: 'circle', label: 'Circles', value: 29 },
    { id: 'section', label: 'Sections', value: 1034 },
    // SAMPLE until the database is connected.
    { id: 'consumers', label: 'Total consumers', value: 29418650, sample: true },
    { id: 'active', label: 'Active members', value: 27105320, sample: true },
  ]
}

export async function getHomeCharts() {
  return {
    sample: true,
    // Network size by DISCOM. Totals match the KPIs (11 zones, 29 circles, 1,034 sections).
    network: [
      { discom: 'BESCOM', zones: 4, circles: 9, sections: 368 },
      { discom: 'HESCOM', zones: 2, circles: 7, sections: 233 },
      { discom: 'GESCOM', zones: 2, circles: 5, sections: 165 },
      { discom: 'MESCOM', zones: 2, circles: 4, sections: 136 },
      { discom: 'CESC', zones: 1, circles: 4, sections: 132 },
    ],
    // 11 zones. Circles and sections add up to each DISCOM's totals above.
    zones: [
      { zone: 'Bengaluru Metro North', discom: 'BESCOM', circles: 2, sections: 104 },
      { zone: 'Bengaluru Metro South', discom: 'BESCOM', circles: 2, sections: 98 },
      { zone: 'Bengaluru Rural', discom: 'BESCOM', circles: 3, sections: 96 },
      { zone: 'Chitradurga', discom: 'BESCOM', circles: 2, sections: 70 },
      { zone: 'Hubballi', discom: 'HESCOM', circles: 3, sections: 112 },
      { zone: 'Belagavi', discom: 'HESCOM', circles: 4, sections: 121 },
      { zone: 'Kalaburagi', discom: 'GESCOM', circles: 3, sections: 92 },
      { zone: 'Ballari', discom: 'GESCOM', circles: 2, sections: 73 },
      { zone: 'Mangaluru', discom: 'MESCOM', circles: 2, sections: 64 },
      { zone: 'Shivamogga', discom: 'MESCOM', circles: 2, sections: 72 },
      { zone: 'Mysuru', discom: 'CESC', circles: 4, sections: 132 },
    ],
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
