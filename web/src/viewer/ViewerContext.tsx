import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { PhotoItem } from '../data/DataContext'

interface ViewerSession {
  items: PhotoItem[]
  index: number
}

interface ViewerValue {
  session: ViewerSession | null
  /** open the lightbox on `items[index]`; prev/next move through `items` */
  open: (items: PhotoItem[], index: number) => void
  close: () => void
  step: (dir: 1 | -1) => void
}

const ViewerContext = createContext<ViewerValue | null>(null)

export function ViewerProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ViewerSession | null>(null)

  const open = useCallback((items: PhotoItem[], index: number) => {
    if (items.length === 0 || index < 0 || index >= items.length) return
    setSession({ items, index })
  }, [])
  const close = useCallback(() => setSession(null), [])
  const step = useCallback((dir: 1 | -1) => {
    setSession((s) => (s ? { ...s, index: (s.index + dir + s.items.length) % s.items.length } : s))
  }, [])

  const value = useMemo<ViewerValue>(() => ({ session, open, close, step }), [session, open, close, step])
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>
}

export function useViewer(): ViewerValue {
  const ctx = useContext(ViewerContext)
  if (!ctx) throw new Error('useViewer must be used inside <ViewerProvider>')
  return ctx
}
