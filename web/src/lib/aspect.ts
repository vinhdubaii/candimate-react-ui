import type { Photo } from '../data/types'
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

const pending = new Map<string, Promise<Ratio>>()

/** The shape of a photo if it is already known: from the data file, or measured on an earlier visit. */
export const knownRatio = (photo: Photo): Ratio | undefined =>
  photo.w && photo.h ? { w: photo.w, h: photo.h } : cache[photo.url]

/**
 * For photos with no size in the data file: load the image once to learn its shape.
 * `url` is the cache key; `src` is what gets downloaded (a smaller copy is enough).
 */
export function measureRatio(url: string, src = url): Promise<Ratio> {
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
      img.src = src
    }).finally(() => pending.delete(url))
    pending.set(url, p)
  }
  return p
}
