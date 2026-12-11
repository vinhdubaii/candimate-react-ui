import { thumbUrl } from './thumb'

const SIZE = 32
const MAX_LUMINANCE = 0.07 // keeps white text at about 9:1 or better
const FALLBACK = '#000'
const cache = new Map<string, Promise<string>>()

const channel = (v: number) => {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (r: number, g: number, b: number) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

/** The most common colour (colourful ones count a bit more), darkened. */
function pick(data: Uint8ClampedArray): string {
  const buckets = new Map<number, { score: number; n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]]
    if (a < 128) continue
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
    const bucket = buckets.get(key) ?? { score: 0, n: 0, r: 0, g: 0, b: 0 }
    const max = Math.max(r, g, b)
    bucket.score += 1 + (max ? (max - Math.min(r, g, b)) / max : 0)
    bucket.n += 1
    bucket.r += r
    bucket.g += g
    bucket.b += b
    buckets.set(key, bucket)
  }
  let best: { score: number; n: number; r: number; g: number; b: number } | undefined
  for (const bucket of buckets.values()) if (!best || bucket.score > best.score) best = bucket
  if (!best) return FALLBACK
  let rgb = [best.r / best.n, best.g / best.n, best.b / best.n]
  while (luminance(rgb[0], rgb[1], rgb[2]) > MAX_LUMINANCE) rgb = rgb.map((v) => v * 0.92)
  return `rgb(${rgb.map(Math.round).join(', ')})`
}

/** The darkened main colour of a photo, or black when its pixels can't be read. */
export function dominantColor(url: string): Promise<string> {
  let result = cache.get(url)
  if (!result) {
    result = new Promise<string>((resolve) => {
      const fail = () => {
        cache.delete(url) // try again next time
        resolve(FALLBACK)
      }
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = SIZE
          const context = canvas.getContext('2d', { willReadFrequently: true })!
          context.drawImage(img, 0, 0, SIZE, SIZE)
          resolve(pick(context.getImageData(0, 0, SIZE, SIZE).data))
        } catch {
          fail()
        }
      }
      img.onerror = fail
      // A URL of its own: the browser must not reuse a copy it fetched without CORS for the page.
      const small = thumbUrl(url, 48)
      img.src = small !== url ? small : `${url}${url.includes('?') ? '&' : '?'}color`
    })
    cache.set(url, result)
  }
  return result
}
