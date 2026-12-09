// After Analyse: scroll the page so the result (KPI cards, charts) starts just below the header and the
// search box goes out of view above it (the user scrolls up to search again).
// Waits two frames first, so the result is on the page; scrolling earlier aimed at a place that was still moving.
// The header stays in place during this scroll (it would otherwise slide away), so the scroll stops the header's
// height lower to keep the cards uncut.
// The first row of charts is then sized to the room left on the screen (fitFirstRow), so the first screen shows
// whole blocks only, never a chart cut in half.
export function scrollToResult(ref) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = ref.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('lite')
    const bar = document.querySelector('.topbar')
    const below = bar ? parseFloat(getComputedStyle(bar).top) + bar.offsetHeight : 0 // sticky top + height
    fitFirstRow(el, below)
    document.documentElement.dataset.holdHeader = String(Date.now() + 1500)
    const top = el.getBoundingClientRect().top + window.scrollY - below
    window.scrollTo({ top: Math.max(0, top), behavior: still ? 'auto' : 'smooth' })
  }))
}

const GAP = 16

const SHRINK = 0.7 // charts may be drawn this much smaller at the least to fit the first screen

// Nothing on the first screen may be cut. The cards of the result grid's first row (found by their column
// span) are measured at their own height:
//  - if they fit in the room left under the header and the top blocks, they are stretched to fill it exactly;
//  - if they are a little too tall, they are drawn a little smaller (zoom) so they fit;
//  - if they are much too tall, they start on the next screen, and the room left shows "more below".
// Cards are never clipped and never scroll inside.
function fitFirstRow(anchor, below) {
  const grid = anchor.parentElement?.querySelector('.ar-grid, .cr-grid')
  if (!grid) return
  grid.style.removeProperty('--fit')
  grid.style.removeProperty('--zoom')
  grid.parentElement.querySelector('.more-below')?.remove()
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const first = []
  let used = 0
  for (const card of grid.children) {
    card.classList.remove('fit')
    if (used >= cols) continue
    used += card.classList.contains('full') ? cols : card.classList.contains('wide') ? 2 : 1
    first.push(card)
  }
  if (!first.length) return
  const need = Math.max(...first.map((c) => c.offsetHeight))
  const screen = window.innerHeight - below - 2 * GAP // a whole screen under the header
  const above = grid.getBoundingClientRect().top - anchor.getBoundingClientRect().top
  const room = window.innerHeight - below - above - GAP
  if (need <= room) {
    grid.style.setProperty('--fit', `${room}px`)
  } else if (room / need >= SHRINK) {
    const zoom = room / need
    grid.style.setProperty('--zoom', zoom.toFixed(3))
    grid.style.setProperty('--fit', `${room / zoom}px`)
  } else {
    if (room > 0) {
      const more = document.createElement('p')
      more.className = 'more-below'
      more.style.height = `${room}px`
      more.innerHTML = '<span>More charts below</span><i aria-hidden="true"></i>'
      grid.before(more) // with the gap under it, the charts now start right at the bottom of the screen
    }
    grid.style.setProperty('--fit', `${Math.max(need, screen)}px`) // and fill that screen
  }
  for (const c of first) c.classList.add('fit')
}
