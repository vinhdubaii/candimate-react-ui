import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Button, Glass } from 'glisse'
import { albumLabel } from '../data/DataContext'
import { useFavorites } from '../favorites/FavoritesContext'
import { useViewer } from '../viewer/ViewerContext'
import {
  BookmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  InfoIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons'

const ZOOM = 3
const DRAG_THRESHOLD = 6 // px of movement before a press counts as a drag, not a tap
const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v))

async function downloadPhoto(url: string, filename: string) {
  try {
    const blob = await fetch(url).then((r) => r.blob())
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  } catch {
    // cross-origin fetch can fail; opening the image still lets the person save it
    window.open(url, '_blank', 'noopener')
  }
}

interface Drag {
  sx: number
  sy: number
  px: number
  py: number
  moved: boolean
}

export function Lightbox() {
  const { session, close, step } = useViewer()
  const { isFavorite, toggle } = useFavorites()
  const [downloading, setDownloading] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const drag = useRef<Drag | null>(null)
  const [dragging, setDragging] = useState(false)

  // Zoom, pan and the info box belong to one photo: tracking which photo they were set for
  // resets them whenever the photo changes, with no effect needed.
  const [zoomSrc, setZoomSrc] = useState<string | null>(null)
  const [panState, setPanState] = useState({ src: '', x: 0, y: 0 })
  const [infoSrc, setInfoSrc] = useState<string | null>(null)

  const active = session !== null

  // A modal <dialog> goes in the top layer, so the viewer opens above any panel that is still open.
  useEffect(() => {
    if (active && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal()
  }, [active])

  useEffect(() => {
    if (!active) return
    // Capture phase + stopImmediatePropagation: Escape must close only the viewer,
    // not the panel the person opened it from (which also listens for Escape).
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'ArrowRight') step(1)
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
    }
  }, [active, close, step])

  // warm the cache for the neighbours so next/prev feel instant
  const index = session?.index ?? 0
  const items = session?.items
  useEffect(() => {
    if (!items) return
    for (const d of [-1, 1, 2]) {
      const n = items[(index + d + items.length) % items.length]
      new Image().src = n.photo.full || n.photo.url
    }
  }, [items, index])

  if (!session) return null
  const { photo, album } = session.items[session.index]
  const src = photo.full || photo.url
  const fav = isFavorite(photo.url)
  const zoomed = zoomSrc === src
  const pan = panState.src === src ? panState : { src, x: 0, y: 0 }
  const infoOpen = infoSrc === src

  function toggleZoom() {
    setZoomSrc(zoomed ? null : src)
    setPanState({ src, x: 0, y: 0 })
  }

  function onPointerDown(e: PointerEvent<HTMLImageElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y, moved: false }
    setDragging(true)
  }
  function onPointerMove(e: PointerEvent<HTMLImageElement>) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) d.moved = true
    if (!d.moved || !zoomed) return
    const img = e.currentTarget
    setPanState({
      src,
      x: clamp(d.px + dx, (img.offsetWidth * (ZOOM - 1)) / 2),
      y: clamp(d.py + dy, (img.offsetHeight * (ZOOM - 1)) / 2),
    })
  }
  function onPointerUp(e: PointerEvent<HTMLImageElement>) {
    const d = drag.current
    drag.current = null
    setDragging(false)
    if (!d) return
    if (!d.moved) {
      toggleZoom() // a light tap zooms in or back out
    } else if (!zoomed && e.pointerType !== 'mouse') {
      // a horizontal swipe changes photo; while zoomed a swipe pans instead
      const dx = e.clientX - d.sx
      const dy = Math.abs(e.clientY - d.sy)
      if (Math.abs(dx) > 40 && dy < 80) step(dx < 0 ? 1 : -1)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      data-theme="dark"
      data-zoomed={zoomed || undefined}
      aria-label={photo.name}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="lightbox-scrim" onClick={close} />
      <img
        key={src}
        className="lightbox-img"
        data-zoomed={zoomed || undefined}
        data-dragging={dragging || undefined}
        style={zoomed ? { transform: `translate(${pan.x}px, ${pan.y}px) scale(${ZOOM})` } : undefined}
        src={src}
        alt={photo.name}
        draggable={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null
          setDragging(false)
        }}
      />

      <div className="lightbox-top">
        <Button
          icon={zoomed ? <ZoomOutIcon /> : <ZoomInIcon />}
          aria-label={zoomed ? 'Thu nhỏ' : 'Phóng to'}
          onClick={toggleZoom}
        />
        <Button
          icon={<InfoIcon />}
          aria-label="Thông tin ảnh"
          aria-pressed={infoOpen}
          variant={infoOpen ? 'filled' : 'glass'}
          onClick={() => setInfoSrc(infoOpen ? null : src)}
        />
        <Button
          icon={<BookmarkIcon filled={fav} />}
          aria-label={fav ? 'Bỏ yêu thích' : 'Yêu thích'}
          aria-pressed={fav}
          variant={fav ? 'filled' : 'glass'}
          onClick={() => toggle(photo.url)}
        />
        <Button
          icon={<DownloadIcon />}
          aria-label="Tải ảnh"
          loading={downloading}
          onClick={async () => {
            setDownloading(true)
            await downloadPhoto(src, photo.name + '.jpg')
            setDownloading(false)
          }}
        />
        <Button icon={<CloseIcon />} aria-label="Đóng" onClick={close} autoFocus />
      </div>

      {infoOpen && (
        <Glass className="lightbox-info" role="status">
          <div>
            <span>Album</span>
            <strong>{albumLabel(album)}</strong>
          </div>
          <div>
            <span>Ảnh</span>
            <strong>{photo.name}</strong>
          </div>
        </Glass>
      )}

      <Glass className="lightbox-bar" data-hidden={zoomed || undefined}>
        <Button icon={<ChevronLeftIcon />} aria-label="Ảnh trước" onClick={() => step(-1)} />
        <div className="lightbox-caption">
          <strong>{photo.name}</strong>
          <span>
            {albumLabel(album)} · {session.index + 1} / {session.items.length}
          </span>
        </div>
        <Button icon={<ChevronRightIcon />} aria-label="Ảnh sau" onClick={() => step(1)} />
      </Glass>
    </dialog>
  )
}
