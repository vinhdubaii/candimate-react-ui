import { useCallback, useEffect, useState } from 'react'

/** A short message that hides itself. */
export function useToast(): [string | null, (message: string | null) => void] {
  const [toast, setToast] = useState<{ text: string } | null>(null)
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])
  const show = useCallback((text: string | null) => text && setToast({ text }), [])
  return [toast?.text ?? null, show]
}
