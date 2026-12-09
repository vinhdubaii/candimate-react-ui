import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

// Only the (paused) music panel still uses this; everything else is a page now.
export type PanelName = 'music'

interface PanelsValue {
  panel: PanelName | null
  open: (name: PanelName) => void
  toggle: (name: PanelName) => void
  close: () => void
}

const PanelsContext = createContext<PanelsValue | null>(null)

/** One panel at a time. Not mounted while the music player is paused. */
export function PanelsProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<PanelName | null>(null)
  const open = useCallback((name: PanelName) => setPanel(name), [])
  const toggle = useCallback((name: PanelName) => setPanel((p) => (p === name ? null : name)), [])
  const close = useCallback(() => setPanel(null), [])
  const value = useMemo(() => ({ panel, open, toggle, close }), [panel, open, toggle, close])
  return <PanelsContext.Provider value={value}>{children}</PanelsContext.Provider>
}

export function usePanels(): PanelsValue {
  const ctx = useContext(PanelsContext)
  if (!ctx) throw new Error('usePanels must be used inside <PanelsProvider>')
  return ctx
}
