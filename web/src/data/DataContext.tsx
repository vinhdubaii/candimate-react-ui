import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchAlbumIndex, fetchAlbumPhotos, fetchYears } from './api'
import type { AlbumSummary, Photo } from './types'

export function albumFileToId(file: string): string {
  return 'album-' + file.replace('.json', '').replace(/[^a-z0-9]/gi, '-').toLowerCase()
}

export interface AlbumInfo extends AlbumSummary {
  id: string
  photos: Photo[]
}

/** A photo together with the album it belongs to. */
export interface PhotoItem {
  photo: Photo
  album: AlbumInfo
}

export const albumLabel = (a: AlbumSummary) => `${a.emoji} ${a.title}`

interface DataValue {
  status: 'loading' | 'ready' | 'error'
  year: string | null
  albums: AlbumInfo[]
  /** every photo of the year, in album order */
  items: PhotoItem[]
  /** the same photos in one random order, fixed for this visit */
  shuffled: PhotoItem[]
}

const DataContext = createContext<DataValue | null>(null)

function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: DataValue['status']; year: string | null; albums: AlbumInfo[] }>({
    status: 'loading',
    year: null,
    albums: [],
  })
  const [seed] = useState(() => Math.random())

  useEffect(() => {
    let alive = true
    ;(async () => {
      let years: string[]
      try {
        years = await fetchYears()
      } catch {
        years = ['2026']
      }
      const year = years[years.length - 1] // the last entry is the newest year
      try {
        const index = await fetchAlbumIndex(year)
        const albums = await Promise.all(
          index.map(async (a): Promise<AlbumInfo> => {
            const photos = await fetchAlbumPhotos(year, a.file).catch(() => [])
            return { ...a, id: albumFileToId(a.file), photos }
          }),
        )
        if (alive) setState({ status: 'ready', year, albums })
      } catch {
        if (alive) setState({ status: 'error', year, albums: [] })
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const value = useMemo<DataValue>(() => {
    const items = state.albums.flatMap((album) => album.photos.map((photo) => ({ photo, album })))
    // `seed` only keeps the memo stable; the shuffle happens once per load.
    void seed
    return { ...state, items, shuffled: shuffle(items) }
  }, [state, seed])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
