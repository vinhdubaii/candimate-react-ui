import { useEffect, useRef, useState } from 'react'
import type { PhotoItem } from '../data/DataContext'
import { useSlideshow } from '../slideshow/SlideshowContext'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PauseIcon, PlayIcon } from './icons'

const SEGMENT_LIMIT = 40 // beyond this a bar per photo is just noise, so show one bar for the current photo

function SlideshowView({ items, progress, onClose }: { items: PhotoItem[]; progress: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = items.length

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + n) % n)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + n) % n)
      else if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % n)
      else if (e.key === ' ') setPaused((p) => !p)
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [n, onClose])

  // preload the next two photos so changing slides doesn't stall
  useEffect(() => {
    for (const d of [1, 2]) {
      const it = items[(index + d) % n]
      new Image().src = it.photo.full || it.photo.url
    }
  }, [items, index, n])

  const { photo } = items[index]
  const segmented = progress && n <= SEGMENT_LIMIT
  const bars = segmented ? n : 1
  const active = segmented ? index : 0

  return (
    <dialog
      ref={dialogRef}
      className="slideshow"
      aria-label="Trình chiếu ảnh"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="slideshow-scrim" onClick={onClose} />
      <img key={photo.url} className="slideshow-img" src={photo.full || photo.url} alt={photo.name} />

      {/* Timing comes from the active bar's CSS animation: it ends after 5s and moves on, and pausing freezes it exactly where it is. */}
      <div className="ss-progress" data-hidden={!progress || undefined} aria-hidden="true">
        {Array.from({ length: bars }, (_, i) => (
          <span key={i} className="ss-seg">
            {i < active && <span className="ss-fill ss-fill-done" />}
            {i === active && (
              <span
                key={index}
                className="ss-fill ss-fill-run"
                style={{ animationPlayState: paused ? 'paused' : 'running' }}
                onAnimationEnd={() => go(1)}
              />
            )}
          </span>
        ))}
      </div>

      <div className="slideshow-bar">
        <button type="button" className="icon-btn on-photo" aria-label="Ảnh trước" onClick={() => go(-1)}>
          <ChevronLeftIcon />
        </button>
        <button
          type="button"
          className="icon-btn on-photo"
          aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
        <button type="button" className="icon-btn on-photo" aria-label="Ảnh sau" onClick={() => go(1)}>
          <ChevronRightIcon />
        </button>
        <button type="button" className="icon-btn on-photo" aria-label="Đóng trình chiếu" onClick={onClose} autoFocus>
          <CloseIcon />
        </button>
      </div>
    </dialog>
  )
}

export function Slideshow() {
  const { session, stop } = useSlideshow()
  if (!session) return null
  // keyed by session id so each new slideshow starts from the first photo, unpaused
  return <SlideshowView key={session.id} items={session.items} progress={session.progress} onClose={stop} />
}
