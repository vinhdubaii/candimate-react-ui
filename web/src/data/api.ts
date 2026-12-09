import type { AlbumSummary, Photo } from './types'

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return (await res.json()) as T
}

// File names contain spaces and accents, so encode each path segment.
const seg = (s: string) => encodeURIComponent(s)

export const fetchYears = () => getJson<string[]>('/data/index.json')

export const fetchAlbumIndex = (year: string) =>
  getJson<AlbumSummary[]>(`/data/${seg(year)}/index.json`)

// Album files are usually `[ { id, title, date, photos: [...] } ]`, but the old
// loader also accepted a bare object or a bare array of photos, so keep doing that.
function extractPhotos(data: unknown): Photo[] {
  if (!data) return []
  if (Array.isArray(data)) {
    const first = data[0] as { photos?: Photo[] } | undefined
    return first?.photos ?? (data as Photo[])
  }
  return (data as { photos?: Photo[] }).photos ?? []
}

export async function fetchAlbumPhotos(year: string, file: string): Promise<Photo[]> {
  return extractPhotos(await getJson<unknown>(`/data/${seg(year)}/albums/${seg(file)}`))
}

export const fetchWallpapers = () => getJson<string[]>('/themes/manifest.json')
