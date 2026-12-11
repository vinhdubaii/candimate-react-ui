import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Scroll position of every history entry. The browser's own restoration runs before React has drawn
// the page again, so it is turned off and done here.
const positions = new Map<string, number>()

const isPin = (path: string) => path.startsWith('/pin/')

export function useScrollMemory() {
  const { key, pathname } = useLocation()
  const type = useNavigationType()
  const current = useRef({ key, pathname })

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    const onScroll = () => positions.set(current.current.key, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    const prev = current.current
    if (prev.key === key) return
    current.current = { key, pathname }
    if (type === 'POP') {
      const y = positions.get(key) ?? 0
      window.scrollTo(0, y)
      // once more after the grid has settled its columns
      const frame = requestAnimationFrame(() => window.scrollTo(0, y))
      return () => cancelAnimationFrame(frame)
    }
    // a new page starts at the top; opening the comments (same path) stays where it was
    if (prev.pathname !== pathname && (isPin(prev.pathname) || isPin(pathname) || pathname.startsWith('/albums/'))) {
      window.scrollTo(0, 0)
    }
    positions.set(key, window.scrollY)
  }, [key, pathname, type])
}
