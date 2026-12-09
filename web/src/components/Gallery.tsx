import { useViewer } from '../viewer/ViewerContext'
import type { PhotoItem } from '../data/DataContext'
import { PhotoCard } from './PhotoCard'

/** Masonry of photos; opening one lets the lightbox step through this same list. */
export function Gallery({ items }: { items: PhotoItem[] }) {
  const { open } = useViewer()
  if (items.length === 0) return <p className="panel-empty">Không có ảnh nào 😔</p>
  return (
    <div className="gallery">
      {items.map((it, i) => (
        <PhotoCard key={it.photo.url} photo={it.photo} index={i} onOpen={(idx) => open(items, idx)} />
      ))}
    </div>
  )
}
