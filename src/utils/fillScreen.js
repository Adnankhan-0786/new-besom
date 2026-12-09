import { useEffect } from 'react'

// Makes the element at least as tall as the rest of the first screen (from its top to the bottom of the window,
// less the gap before the next block), so the next block starts just below the first screen and never peeks in
// half cut. If it is already taller, it keeps its own height.
// Measured again when the window is resized, when the web font has loaded (text sizes change a little) and once
// the opening animations are over.
export function useFillScreen(ref, ready, gap = 16) {
  useEffect(() => {
    const el = ref.current
    if (!ready || !el) return
    const fit = () => {
      el.style.minHeight = ''
      const room = window.innerHeight - (el.getBoundingClientRect().top + window.scrollY) - gap
      if (room > el.offsetHeight) el.style.minHeight = `${room}px`
    }
    fit()
    let alive = true
    document.fonts?.ready.then(() => alive && fit())
    const late = setTimeout(fit, 900)
    window.addEventListener('resize', fit)
    return () => { alive = false; clearTimeout(late); window.removeEventListener('resize', fit) }
  }, [ref, ready, gap])
}
