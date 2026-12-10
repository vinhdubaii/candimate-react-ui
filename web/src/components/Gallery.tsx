import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useFavorites } from '../favorites/FavoritesContext'
import { useViewer } from '../viewer/ViewerContext'
import type { PhotoItem } from '../data/DataContext'
import { knownRatio } from '../lib/aspect'
import { useIsMobile } from '../lib/useMediaQuery'
import { PhotoCard } from './PhotoCard'

const BATCH = 40 // cards added each time the end of the grid gets close
const MAX_COLUMNS = 4
const MIN_COLUMN = 180 // px; a narrower desktop window gets 3 or 2 columns
const GAP = 16 // px, same as .gallery in index.css
const FOOT = 0.15 // the "…" row under each photo, as a fraction of the column width
const LEVEL = 0.1 // columns this close in height count as level, so the order stays left to right

// How many cards each history entry had rendered, so "back" finds the page as tall as it was left.
const rendered = new Map<string, number>()

const columnsFor = (width: number) =>
  Math.min(MAX_COLUMNS, Math.max(2, Math.floor((width + GAP) / (MIN_COLUMN + GAP))))

/** Masonry of pins; opening one lets the lightbox step through this same list. */
export function Gallery({ items, inAlbum = false }: { items: PhotoItem[]; inAlbum?: boolean }) {
  const { open } = useViewer()
  const { map, toggle } = useFavorites()
  const navigate = useNavigate()
  const mobile = useIsMobile()
  const { pathname, key } = useLocation()
  const entry = `${pathname}:${key}`

  const onOpen = useCallback((index: number) => open(items, index), [open, items])
  const onAlbum = useCallback((id: string) => navigate(`/albums/${id}`), [navigate])

  const [count, setCount] = useState(() => rendered.get(entry) ?? BATCH)
  useEffect(() => {
    rendered.set(entry, count)
  }, [entry, count])

  const empty = items.length === 0
  const box = useRef<HTMLDivElement>(null)
  const [desktopColumns, setDesktopColumns] = useState(MAX_COLUMNS)
  const columns = mobile ? 2 : desktopColumns

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const update = () => setDesktopColumns(columnsFor(el.clientWidth))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [empty])

  // Add the next batch while the end of the grid is within about a screen of the viewport.
  // The observer is rebuilt after each batch, so it fires again if the end is still close.
  const end = useRef<HTMLDivElement>(null)
  const more = count < items.length
  useEffect(() => {
    const el = end.current
    if (!el || !more) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        setCount((c) => c + BATCH)
      },
      { rootMargin: '1200px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [count, more])

  // The height used to place each photo is fixed the first time, so a photo never changes column
  // when more are added or when its real shape is measured later.
  const [shapes] = useState(() => new Map<string, number>())

  // Each photo goes to the shortest column, leftmost first.
  const layout = useMemo(() => {
    const cols = Array.from({ length: columns }, () => [] as { item: PhotoItem; index: number; id: string }[])
    const heights = Array.from({ length: columns }, () => 0)
    const seen = new Map<string, number>() // a few photos are listed twice; keys must stay unique

    items.slice(0, count).forEach((item, index) => {
      const url = item.photo.url
      let shape = shapes.get(url)
      if (shape === undefined) {
        const r = knownRatio(item.photo)
        shape = r ? r.h / r.w : 5 / 4
        shapes.set(url, shape)
      }
      const name = `${item.album.id}:${url}`
      const copy = seen.get(name) ?? 0
      seen.set(name, copy + 1)

      const lowest = Math.min(...heights)
      const c = heights.findIndex((h) => h <= lowest + LEVEL)
      cols[c].push({ item, index, id: copy ? `${name}:${copy}` : name })
      heights[c] += shape + FOOT
    })
    return cols
  }, [items, count, columns, shapes])

  if (empty) return <p className="empty">Không có ảnh nào 😔</p>
  return (
    <>
      <div className="gallery" ref={box}>
        {layout.map((column, c) => (
          <div className="gallery-col" key={c}>
            {column.map(({ item, index, id }) => (
              <PhotoCard
                key={id}
                item={item}
                index={index}
                saved={Boolean(map[item.photo.url])}
                onOpen={onOpen}
                onSave={toggle}
                onAlbum={inAlbum ? undefined : onAlbum}
              />
            ))}
          </div>
        ))}
      </div>
      {more && <div ref={end} aria-hidden="true" />}
    </>
  )
}
