import { useEffect, useRef } from 'react'

// Counts a number up from 0 when it first appears, writing straight to the element's text.
// Returns a ref for the element. Shows the final value at once for reduced motion and lite mode.
export function useCountUp(value, format, duration = 1100) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const still = document.documentElement.classList.contains('lite')
      || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) { el.textContent = format(value); return }

    let frame = 0, start = 0
    const step = (now) => {
      start ||= now
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      el.textContent = format(t === 1 ? value : Math.round(value * eased))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, format, duration])

  return ref
}
