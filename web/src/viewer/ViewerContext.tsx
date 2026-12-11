import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { PhotoItem } from '../data/DataContext'

/** Told which photo was showing when the viewer was closed, and whether its comments were asked for. */
type OnClose = (last: PhotoItem, toComments: boolean) => void

interface ViewerSession {
  items: PhotoItem[]
  index: number
  onClose?: OnClose
}

interface ViewerValue {
  session: ViewerSession | null
  /** open the lightbox on `items[index]`; prev/next move through `items` */
  open: (items: PhotoItem[], index: number, onClose?: OnClose) => void
  close: () => void
  /** close and go to the comments of the photo that was showing */
  closeToComments: () => void
  /** close without telling anyone (the page underneath changed) */
  dismiss: () => void
  step: (dir: 1 | -1) => void
}

const ViewerContext = createContext<ViewerValue | null>(null)

export function ViewerProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ViewerSession | null>(null)

  const latest = useRef(session)
  useEffect(() => {
    latest.current = session
  }, [session])

  const open = useCallback((items: PhotoItem[], index: number, onClose?: OnClose) => {
    if (items.length === 0 || index < 0 || index >= items.length) return
    setSession({ items, index, onClose })
  }, [])
  const dismiss = useCallback(() => {
    latest.current = null
    setSession(null)
  }, [])
  const finish = useCallback(
    (toComments: boolean) => {
      const s = latest.current
      if (!s) return
      dismiss()
      s.onClose?.(s.items[s.index], toComments)
    },
    [dismiss],
  )
  const close = useCallback(() => finish(false), [finish])
  const closeToComments = useCallback(() => finish(true), [finish])
  const step = useCallback((dir: 1 | -1) => {
    setSession((s) => (s ? { ...s, index: (s.index + dir + s.items.length) % s.items.length } : s))
  }, [])

  const value = useMemo<ViewerValue>(
    () => ({ session, open, close, closeToComments, dismiss, step }),
    [session, open, close, closeToComments, dismiss, step],
  )
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>
}

export function useViewer(): ViewerValue {
  const ctx = useContext(ViewerContext)
  if (!ctx) throw new Error('useViewer must be used inside <ViewerProvider>')
  return ctx
}
