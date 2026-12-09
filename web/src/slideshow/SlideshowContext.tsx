import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useMatch } from 'react-router-dom'
import { useData, type PhotoItem } from '../data/DataContext'

interface Session {
  id: number
  items: PhotoItem[]
  /** an album in its own order: show the Story-style progress bar */
  progress: boolean
}

interface SlideshowValue {
  session: Session | null
  start: (items: PhotoItem[], progress: boolean) => void
  stop: () => void
}

const SlideshowContext = createContext<SlideshowValue | null>(null)

export function SlideshowProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const start = useCallback((items: PhotoItem[], progress: boolean) => {
    if (items.length === 0) return
    setSession((prev) => ({ id: (prev?.id ?? 0) + 1, items, progress }))
  }, [])
  const stop = useCallback(() => setSession(null), [])
  const value = useMemo(() => ({ session, start, stop }), [session, start, stop])
  return <SlideshowContext.Provider value={value}>{children}</SlideshowContext.Provider>
}

export function useSlideshow(): SlideshowValue {
  const ctx = useContext(SlideshowContext)
  if (!ctx) throw new Error('useSlideshow must be used inside <SlideshowProvider>')
  return ctx
}

/**
 * The slideshow button's behaviour, as before: inside an album it plays that album in order
 * with a progress bar; anywhere else it plays every photo in random order.
 */
export function useStartSlideshow(): () => void {
  const { start } = useSlideshow()
  const { albums, shuffled } = useData()
  const match = useMatch('/albums/:id')
  return useCallback(() => {
    const album = match ? albums.find((a) => a.id === match.params.id) : undefined
    if (album) start(album.photos.map((photo) => ({ photo, album })), true)
    else start(shuffled, false)
  }, [match, albums, shuffled, start])
}
