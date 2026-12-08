const nf = new Intl.NumberFormat('en-IN')

export const formatNumber = (n) => (n == null ? '—' : nf.format(n))
// Use per consumer: small values keep one decimal (4.6, not 5; 0.4, not 0), big ones are whole numbers.
export const formatUse = (n) => (n == null || !Number.isFinite(n) ? '—' : Math.abs(n) < 100 ? nf.format(Math.round(n * 10) / 10) : nf.format(Math.round(n)))
export const formatPercent = (n, digits = 1) => (n == null ? '—' : `${n.toFixed(digits)}%`)

// Date in Indian style: "7 Dec 2026"
export const formatDate = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

// Big numbers, short, Indian style: 1,250 -> "1.3 K", 3,40,000 -> "3.4 L", 2,10,00,000 -> "2.1 Cr"
export const formatCompact = (n) => {
  if (n == null) return '—'
  const a = Math.abs(n)
  if (a >= 1e7) return `${(n / 1e7).toFixed(a >= 1e8 ? 0 : 1)} Cr`
  if (a >= 1e5) return `${(n / 1e5).toFixed(a >= 1e6 ? 0 : 1)} L`
  if (a >= 1e3) return `${(n / 1e3).toFixed(a >= 1e4 ? 0 : 1)} K`
  return nf.format(Math.round(n))
}
