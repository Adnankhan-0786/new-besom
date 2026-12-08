// After Analyse: scroll the page so the result (KPI cards, charts) starts just below the header and the
// search box goes out of view above it (the user scrolls up to search again).
// Waits two frames first, so the search box has finished shrinking and the result is on the page;
// scrolling earlier aimed at a place that was still moving, and the page sometimes did not scroll at all.
// The header stays in place during this scroll (it would otherwise slide away and leave a gap where the
// search box peeks through), so the scroll stops the header's height lower to keep the cards uncut.
export function scrollToResult(ref) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = ref.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('lite')
    const bar = document.querySelector('.topbar')
    const below = bar ? parseFloat(getComputedStyle(bar).top) + bar.offsetHeight : 0 // sticky top + height
    document.documentElement.dataset.holdHeader = String(Date.now() + 1500)
    const top = el.getBoundingClientRect().top + window.scrollY - below
    window.scrollTo({ top: Math.max(0, top), behavior: still ? 'auto' : 'smooth' })
  }))
}
