import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { KEYS, readJson, writeJson } from '../lib/storage'

type FavMap = Record<string, number> // photo url -> time it was saved

interface FavoritesValue {
  map: FavMap
  isFavorite: (url: string) => boolean
  toggle: (url: string) => void
}

const FavoritesContext = createContext<FavoritesValue | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [map, setMap] = useState<FavMap>(() => readJson<FavMap>(KEYS.favorites, {}))

  const toggle = useCallback((url: string) => {
    setMap((prev) => {
      const next = { ...prev }
      if (next[url]) delete next[url]
      else next[url] = Date.now()
      writeJson(KEYS.favorites, next)
      return next
    })
  }, [])

  const value = useMemo<FavoritesValue>(
    () => ({ map, toggle, isFavorite: (url) => Boolean(map[url]) }),
    [map, toggle],
  )
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites(): FavoritesValue {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites must be used inside <FavoritesProvider>')
  return ctx
}
