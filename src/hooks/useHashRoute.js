import { useEffect, useState } from 'react'

// Tiny hash router: "#/home" -> "/home". No library needed for a few pages.
const read = () => (typeof window === 'undefined' ? '/' : window.location.hash.replace(/^#/, '') || '/')

export function useHashRoute() {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const onChange = () => setPath(read())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

export const navigate = (path) => { window.location.hash = path }
