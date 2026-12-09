// One shared observer for the whole gallery instead of one per photo.
const callbacks = new WeakMap<Element, () => void>()
let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const cb = callbacks.get(e.target)
        observer?.unobserve(e.target)
        callbacks.delete(e.target)
        cb?.()
      }
    },
    { rootMargin: '600px 0px' }, // start loading a screen or so before it scrolls in
  )
  return observer
}

/** Calls `cb` once, when `el` is within 600px of the viewport. Returns a cleanup. */
export function observeOnce(el: Element, cb: () => void): () => void {
  callbacks.set(el, cb)
  getObserver().observe(el)
  return () => {
    callbacks.delete(el)
    observer?.unobserve(el)
  }
}
