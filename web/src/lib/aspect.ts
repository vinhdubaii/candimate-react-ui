import { KEYS, readJson, writeJson } from './storage'

export interface Ratio {
  w: number
  h: number
}

// Same cache key as the old app, so ratios measured before are reused.
const cache: Record<string, Ratio> = readJson(KEYS.arCache, {})
let saving = false

function persist() {
  if (saving) return
  saving = true
  setTimeout(() => {
    writeJson(KEYS.arCache, cache)
    saving = false
  }, 400)
}

export const cachedRatio = (url: string): Ratio | undefined => cache[url]

const pending = new Map<string, Promise<Ratio>>()

/** Load the image once to learn its shape, so the gallery can reserve the right height. */
export function measureRatio(url: string): Promise<Ratio> {
  const hit = cache[url]
  if (hit) return Promise.resolve(hit)
  let p = pending.get(url)
  if (!p) {
    p = new Promise<Ratio>((resolve) => {
      const img = new Image()
      img.onload = () => {
        const r = { w: img.naturalWidth || 4, h: img.naturalHeight || 5 }
        cache[url] = r
        persist()
        resolve(r)
      }
      img.onerror = () => resolve({ w: 4, h: 5 }) // fall back to a portrait box
      img.src = url
    }).finally(() => pending.delete(url))
    pending.set(url, p)
  }
  return p
}
