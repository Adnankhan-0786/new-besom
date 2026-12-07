import { useEffect, useState } from 'react'

// True while the user scrolls down past `offset`; false as soon as they scroll up.
export function useHideOnScroll(offset = 72) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (Math.abs(y - last) > 6) {
          setHidden(y > last && y > offset)
          last = y
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [offset])
  return hidden
}
