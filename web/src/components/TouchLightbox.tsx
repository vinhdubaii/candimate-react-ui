import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { dominantColor } from '../lib/dominantColor'
import { downloadPhoto } from '../lib/download'
import { pinPath } from '../lib/pin'
import { sharePin } from '../lib/share'
import { useToast } from '../lib/useToast'
import { useSettings } from '../settings/SettingsContext'
import { useViewer } from '../viewer/ViewerContext'
import { CloseIcon, DownloadIcon, MoreIcon, ShareIcon } from './icons'

const SLIDE_GAP = 16 // px between photos while swiping
const SLOP = 8 // px before a press becomes a drag
const DOUBLE_TAP_MS = 280
const MAX_ZOOM = 4
const TAP_ZOOM = 2.5
const FLICK = 0.4 // px per ms
const ANIMATION_MS = 240

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

interface Point {
  x: number
  y: number
}
interface Zoom extends Point {
  s: number
}
type Mode = 'idle' | 'press' | 'swipe-x' | 'swipe-down' | 'swipe-up' | 'pan' | 'pinch' | 'done'

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * The lightbox on phones. Swipe left/right: next/previous. Swipe down: close. Swipe up: comments.
 * Pinch or double tap: zoom. Tap: hide or show the buttons.
 * Movement is written straight to the elements, so the photo keeps up with the finger.
 */
function Viewer() {
  const { session, close, closeToComments, step } = useViewer()
  const { items, index } = session!
  const { photo } = items[index]
  const count = items.length
  const { perfSaver } = useSettings()

  const dialog = useRef<HTMLDialogElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  const [chrome, setChrome] = useState(true)
  const [menu, setMenu] = useState(false)
  const [color, setColor] = useState('#000')
  const [toast, showToast] = useToast()

  const gesture = useRef({
    pointers: new Map<number, Point>(),
    mode: 'idle' as Mode,
    start: { x: 0, y: 0 },
    delta: { x: 0, y: 0 },
    last: { x: 0, y: 0, t: 0 },
    speed: { x: 0, y: 0 },
    zoom: { s: 1, x: 0, y: 0 } as Zoom,
    from: { s: 1, x: 0, y: 0 } as Zoom,
    pinch: { distance: 1, middle: { x: 0, y: 0 } },
    tap: null as (Point & { t: number }) | null,
    tapTimer: 0,
    downAt: 0,
    busy: 0, // the timer of the animation in progress
  })

  const themeMeta = useRef<HTMLMetaElement>(null)

  useEffect(() => {
    const el = dialog.current
    if (el && !el.open) el.showModal()
    const root = document.documentElement
    const before = { overflow: document.body.style.overflow, overscroll: root.style.overscrollBehavior }
    document.body.style.overflow = 'hidden'
    root.style.overscrollBehavior = 'none' // no pull-to-refresh
    const g = gesture.current
    // iOS Safari zooms the page on pinch regardless of touch-action
    const noZoom = (e: Event) => e.preventDefault()
    document.addEventListener('gesturestart', noZoom)
    // the browser's bar takes the background colour while open
    const found = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const meta = found ?? document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }))
    const theme = meta.content
    themeMeta.current = meta
    return () => {
      document.removeEventListener('gesturestart', noZoom)
      if (found) meta.content = theme
      else meta.remove()
      document.body.style.overflow = before.overflow
      root.style.overscrollBehavior = before.overscroll
      clearTimeout(g.tapTimer)
      clearTimeout(g.busy)
    }
  }, [])

  useEffect(() => {
    if (themeMeta.current) themeMeta.current.content = color
  }, [color])

  // rotation or resize: drop the gesture in progress and fit the photo again
  const reset = useRef(() => {})
  useEffect(() => {
    reset.current = () => {
      const g = gesture.current
      if (g.busy) return
      g.pointers.clear()
      g.mode = 'idle'
      g.zoom = { s: 1, x: 0, y: 0 }
      snapBack()
    }
  })
  useEffect(() => {
    const onResize = () => reset.current()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    let alive = true
    void dominantColor(photo.url).then((c) => alive && setColor(c))
    // have the neighbours' colours and photos ready
    for (const d of [-1, 1]) {
      const near = items[(index + d + count) % count].photo
      void dominantColor(near.url)
      new Image().src = near.full || near.url
    }
    return () => {
      alive = false
    }
  }, [photo.url, items, index, count])

  const duration = () =>
    perfSaver || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ANIMATION_MS

  const current = () => stage.current?.querySelector<HTMLElement>('[data-current] .tl-photo') ?? null

  function place(el: HTMLElement | null, transform: string, animate: boolean) {
    if (!el) return
    el.style.transition = animate && duration() ? `transform ${duration()}ms ease, opacity ${duration()}ms ease` : 'none'
    el.style.transform = transform
  }

  function applyZoom(zoom: Zoom, animate = false) {
    gesture.current.zoom = zoom
    place(current(), zoom.s === 1 && !zoom.x && !zoom.y ? '' : `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})`, animate)
    if (stage.current) stage.current.dataset.zoom = zoom.s.toFixed(2)
  }

  /** Keeps the edges of a zoomed photo from leaving the screen's edges. */
  function bounded(zoom: Zoom): Zoom {
    const box = stage.current!
    const img = current()?.querySelector<HTMLImageElement>('img:last-child')
    const natural = img?.naturalWidth ? img : current()?.querySelector<HTMLImageElement>('img')
    let width = box.clientWidth
    let height = box.clientHeight
    if (natural?.naturalWidth) {
      const fit = Math.min(width / natural.naturalWidth, height / natural.naturalHeight)
      width = natural.naturalWidth * fit
      height = natural.naturalHeight * fit
    }
    const s = clamp(zoom.s, 1, MAX_ZOOM)
    const maxX = Math.max(0, (width * s - box.clientWidth) / 2)
    const maxY = Math.max(0, (height * s - box.clientHeight) / 2)
    return { s, x: clamp(zoom.x, -maxX, maxX), y: clamp(zoom.y, -maxY, maxY) }
  }

  /** A pointer position measured from the middle of the screen, which zooming is relative to. */
  function fromCentre(p: Point): Point {
    const box = stage.current!.getBoundingClientRect()
    return { x: p.x - box.left - box.width / 2, y: p.y - box.top - box.height / 2 }
  }

  function dim(amount: number, animate: boolean) {
    const el = backdrop.current
    if (!el) return
    el.style.transition = animate && duration() ? `opacity ${duration()}ms ease, background-color 0.4s ease` : ''
    el.style.opacity = amount === 1 ? '' : String(amount)
  }

  function snapBack() {
    place(track.current, '', true)
    applyZoom(gesture.current.zoom, true)
    dim(1, true)
    dialog.current?.removeAttribute('data-swiping')
  }

  /** Run `then` once the animation has had time to finish; gestures wait meanwhile. */
  function after(then: () => void) {
    const g = gesture.current
    if (!duration()) return then()
    g.busy = window.setTimeout(() => {
      g.busy = 0
      then()
    }, duration())
  }

  function slide(direction: 1 | -1) {
    const width = stage.current!.clientWidth + SLIDE_GAP
    place(track.current, `translateX(${-direction * width}px)`, true)
    after(() => step(direction))
  }

  function shrinkAway() {
    const box = stage.current!
    const el = current()
    place(el, `translate(${gesture.current.delta.x}px, ${box.clientHeight * 0.45}px) scale(0.3)`, true)
    if (el) el.style.opacity = '0'
    dim(0, true)
    after(close)
  }

  // A new photo: put everything back where it starts, before it is painted.
  useLayoutEffect(() => {
    place(track.current, '', false)
    stage.current?.querySelectorAll<HTMLElement>('.tl-photo').forEach((el) => {
      el.style.transition = 'none'
      el.style.transform = ''
    })
    gesture.current.zoom = { s: 1, x: 0, y: 0 }
    if (stage.current) stage.current.dataset.zoom = '1.00'
  }, [index])

  function tap(point: Point) {
    const g = gesture.current
    const now = performance.now()
    clearTimeout(g.tapTimer)
    if (g.tap && g.downAt - g.tap.t < DOUBLE_TAP_MS && distance(g.tap, point) < 40) {
      g.tap = null
      if (g.zoom.s > 1) applyZoom({ s: 1, x: 0, y: 0 }, true)
      else {
        const p = fromCentre(point)
        applyZoom(bounded({ s: TAP_ZOOM, x: p.x * (1 - TAP_ZOOM), y: p.y * (1 - TAP_ZOOM) }), true)
      }
      return
    }
    g.tap = { ...point, t: now }
    // wait to see whether a second tap follows
    g.tapTimer = window.setTimeout(() => setChrome((c) => !c), DOUBLE_TAP_MS)
  }

  function startDrag(point: Point) {
    const g = gesture.current
    g.start = point
    g.delta = { x: 0, y: 0 }
    g.last = { ...point, t: performance.now() }
    g.speed = { x: 0, y: 0 }
    g.from = g.zoom
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (g.busy || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (g.pointers.size === 1) {
      // a second press in time must not let the first tap's action run
      clearTimeout(g.tapTimer)
      g.downAt = performance.now()
      g.mode = 'press'
      startDrag({ x: e.clientX, y: e.clientY })
    } else if (g.pointers.size === 2) {
      clearTimeout(g.tapTimer)
      g.tap = null
      snapBack()
      const [a, b] = [...g.pointers.values()]
      g.mode = 'pinch'
      g.from = g.zoom
      g.pinch = { distance: distance(a, b) || 1, middle: fromCentre(middle(a, b)) }
    }
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g.pointers.has(e.pointerId)) return
    const point = { x: e.clientX, y: e.clientY }
    g.pointers.set(e.pointerId, point)

    if (g.mode === 'pinch') {
      if (g.pointers.size < 2) return
      const [a, b] = [...g.pointers.values()]
      const now = fromCentre(middle(a, b))
      const s = clamp((g.from.s * distance(a, b)) / g.pinch.distance, 0.8, MAX_ZOOM)
      const k = s / g.from.s
      // the spot between the fingers stays between the fingers
      applyZoom({ s, x: now.x - (g.pinch.middle.x - g.from.x) * k, y: now.y - (g.pinch.middle.y - g.from.y) * k })
      return
    }
    if (g.mode === 'idle' || g.mode === 'done') return

    const dx = point.x - g.start.x
    const dy = point.y - g.start.y
    g.delta = { x: dx, y: dy }
    const t = performance.now()
    const dt = Math.max(1, t - g.last.t)
    g.speed = { x: (point.x - g.last.x) / dt, y: (point.y - g.last.y) / dt }
    g.last = { ...point, t }

    if (g.mode === 'press') {
      if (Math.hypot(dx, dy) < SLOP) return
      clearTimeout(g.tapTimer)
      g.tap = null
      // zoomed in, a drag only ever pans
      g.mode = g.zoom.s > 1 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'swipe-x' : dy > 0 ? 'swipe-down' : 'swipe-up'
      if (g.mode !== 'pan') dialog.current?.setAttribute('data-swiping', g.mode)
    }

    if (g.mode === 'pan') applyZoom(bounded({ s: g.from.s, x: g.from.x + dx, y: g.from.y + dy }))
    else if (g.mode === 'swipe-x') place(track.current, `translateX(${count > 1 ? dx : dx / 4}px)`, false)
    else if (g.mode === 'swipe-down') {
      const progress = clamp(dy / stage.current!.clientHeight, 0, 1)
      place(current(), `translate(${dx}px, ${dy}px) scale(${1 - progress * 0.5})`, false)
      dim(1 - progress * 0.8, false)
    } else if (g.mode === 'swipe-up') place(current(), `translateY(${Math.min(0, dy) * 0.6}px)`, false)
  }

  function onPointerEnd(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g.pointers.delete(e.pointerId)) return
    const cancelled = e.type === 'pointercancel'

    if (g.mode === 'pinch') {
      const next = g.zoom.s < 1.05 ? { s: 1, x: 0, y: 0 } : bounded(g.zoom)
      applyZoom(next, true)
      const left = [...g.pointers.values()][0]
      // the finger still down pans a zoomed photo; otherwise wait until it lifts
      g.mode = !left ? 'idle' : next.s > 1 ? 'pan' : 'done'
      if (left) startDrag(left)
      return
    }
    if (g.pointers.size) return

    const mode = g.mode
    g.mode = 'idle'
    const { x: dx, y: dy } = g.delta
    const fresh = performance.now() - g.last.t < 100
    const speed = fresh ? g.speed : { x: 0, y: 0 }
    dialog.current?.removeAttribute('data-swiping')

    if (cancelled) return snapBack()
    if (mode === 'press') {
      tap({ x: e.clientX, y: e.clientY })
    } else if (mode === 'swipe-x') {
      const far = Math.abs(dx) > stage.current!.clientWidth * 0.25
      const flicked = Math.abs(speed.x) > FLICK && Math.abs(dx) > 30 && speed.x * dx > 0
      if (count > 1 && (far || flicked)) slide(dx < 0 ? 1 : -1)
      else snapBack()
    } else if (mode === 'swipe-down') {
      if (dy > 120 || (speed.y > FLICK && dy > 40)) shrinkAway()
      else snapBack()
    } else if (mode === 'swipe-up') {
      if (dy < -90 || (speed.y < -FLICK && dy < -40)) closeToComments()
      else snapBack()
    }
  }

  // previous, current, next; keyed by position in the list so a photo that stays is not reloaded
  const slides = (count > 1 ? [-1, 0, 1] : [0]).map((offset) => {
    const i = (index + offset + count) % count
    return { offset, key: count > 2 ? i : offset, photo: items[i].photo }
  })

  return (
    <dialog
      ref={dialog}
      className="tl"
      data-chrome={chrome || undefined}
      aria-label={photo.name}
      onCancel={(e) => {
        e.preventDefault()
        if (menu) setMenu(false)
        else close()
      }}
      // Android may close the dialog itself on a repeated Back
      onClose={close}
    >
      <div className="tl-bg" ref={backdrop} style={{ backgroundColor: color }} />
      <div
        className="tl-stage"
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="tl-track" ref={track}>
          {slides.map((s) => (
            <div
              className="tl-slide"
              key={s.key}
              data-current={s.offset === 0 || undefined}
              aria-hidden={s.offset !== 0 || undefined}
              style={{ transform: `translateX(calc(${s.offset * 100}% + ${s.offset * SLIDE_GAP}px))` }}
            >
              <div className="tl-photo">
                {/* the copy the page already has, underneath until the full photo arrives */}
                <img src={s.photo.url} alt="" draggable={false} />
                {s.photo.full && <img src={s.photo.full} alt={s.offset === 0 ? s.photo.name : ''} draggable={false} />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button type="button" className="icon-btn on-photo tl-close" aria-label="Đóng" onClick={close} autoFocus>
        <CloseIcon />
      </button>
      <div className="tl-more">
        <button
          type="button"
          className="icon-btn on-photo"
          aria-label="Thêm tuỳ chọn"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
        >
          <MoreIcon />
        </button>
      </div>
      {menu && <div className="tl-scrim" onClick={() => setMenu(false)} />}
        {menu && (
          <div className="tl-sheet" role="menu">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false)
                void downloadPhoto(photo.full || photo.url, photo.name + '.jpg')
              }}
            >
              <DownloadIcon size={18} />
              Tải ảnh xuống
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false)
                void sharePin(pinPath(photo), photo.name, true).then(showToast)
              }}
            >
              <ShareIcon size={18} />
              Chia sẻ
            </button>
          </div>
        )}
      <button type="button" className="tl-grab" onClick={closeToComments}>
        <span aria-hidden="true" />
        Vuốt lên để xem nhận xét
      </button>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </dialog>
  )
}

export function TouchLightbox() {
  const { session } = useViewer()
  return session ? <Viewer /> : null
}
