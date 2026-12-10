// Writes the shape of every photo into the album files ("w" and "h"), so the gallery can lay a photo
// out before downloading it. Photos that already have a size are skipped.
//
//   npm run sizes                              fill in data/ at the repo root (commit the result)
//   node scripts/add-sizes.mjs public/data     what `npm run build` does, on the build's own copy
//
// It never fails the build: a photo that can't be measured is left as it is, and the app measures
// it in the browser as before.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dataDir = resolve(process.argv[2] ?? '../data')
const PARALLEL = 12
const TIMEOUT_MS = 15_000

/** A small JPEG copy of the photo: only its proportions matter. */
const probeUrl = (url) => url.replace(/(\/image\/upload\/)(?:[^/]*w_800[^/]*)\//, '$1f_jpg,q_auto,w_200/')

/** Width and height from a JPEG's "start of frame" segment. */
export function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let i = 2
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null
    const marker = buf[i + 1]
    if (marker === 0xff) {
      i += 1 // padding
      continue
    }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isFrame) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }
    i += 2 + buf.readUInt16BE(i + 2)
  }
  return null
}

async function measure(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(probeUrl(url), { signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (!res.ok) continue
      const size = jpegSize(Buffer.from(await res.arrayBuffer()))
      if (size?.w && size.h) return size
    } catch {
      // network error or timeout: try once more
    }
  }
  return null
}

// Same shapes the app accepts: [ { photos } ], { photos } or a bare array of photos.
const photosOf = (data) => (Array.isArray(data) ? (data[0]?.photos ?? data) : (data.photos ?? []))

const files = []
for (const year of existsSync(dataDir) ? readdirSync(dataDir, { withFileTypes: true }) : []) {
  const albums = join(dataDir, year.name, 'albums')
  if (!year.isDirectory() || !existsSync(albums)) continue
  for (const name of readdirSync(albums)) {
    if (!name.endsWith('.json')) continue
    const path = join(albums, name)
    try {
      const text = readFileSync(path, 'utf8')
      files.push({ path, text, data: JSON.parse(text.replace(/^﻿/, '')) })
    } catch (error) {
      console.warn(`add-sizes: skipped ${path}: ${error.message}`)
    }
  }
}

const todo = files.flatMap((file) =>
  photosOf(file.data)
    .filter((photo) => photo.url && !(photo.w && photo.h))
    .map((photo) => ({ file, photo })),
)

let next = 0
let done = 0
let failed = 0
const changed = new Set()

async function worker() {
  // Stop early when nothing at all gets through (no network): don't hold up the build.
  while (next < todo.length && !(done === 0 && failed >= PARALLEL * 2)) {
    const { file, photo } = todo[next++]
    const size = await measure(photo.url)
    if (size) {
      photo.w = size.w
      photo.h = size.h
      changed.add(file)
      done++
    } else failed++
  }
}

await Promise.all(Array.from({ length: PARALLEL }, worker))

for (const file of changed) {
  const eol = file.text.includes('\r\n') ? '\r\n' : '\n'
  const json = JSON.stringify(file.data, null, 2).replace(/\n/g, eol)
  writeFileSync(file.path, file.text.endsWith('\n') ? json + eol : json)
}

console.log(`add-sizes: ${done} measured, ${todo.length - done} still without a size, ${changed.size} files written`)
