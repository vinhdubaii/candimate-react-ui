import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFavorites } from '../favorites/FavoritesContext'
import { useViewer } from '../viewer/ViewerContext'
import type { PhotoItem } from '../data/DataContext'
import { PhotoCard } from './PhotoCard'

/** Masonry of pins; opening one lets the lightbox step through this same list. */
export function Gallery({ items, inAlbum = false }: { items: PhotoItem[]; inAlbum?: boolean }) {
  const { open } = useViewer()
  const { map, toggle } = useFavorites()
  const navigate = useNavigate()
  const onOpen = useCallback((index: number) => open(items, index), [open, items])
  const onAlbum = useCallback((id: string) => navigate(`/albums/${id}`), [navigate])

  if (items.length === 0) return <p className="empty">Không có ảnh nào 😔</p>
  return (
    <div className="gallery">
      {items.map((it, i) => (
        <PhotoCard
          key={`${it.album.id}:${it.photo.url}`}
          item={it}
          index={i}
          saved={Boolean(map[it.photo.url])}
          onOpen={onOpen}
          onSave={toggle}
          onAlbum={inAlbum ? undefined : onAlbum}
        />
      ))}
    </div>
  )
}
