import type { PhotoItem } from '../data/DataContext'
import type { Photo } from '../data/types'

/** The Cloudinary public id (last path segment without the extension). Also `photo_id` in the database. */
export const photoId = (photo: Photo): string =>
  photo.url.split(/[?#]/)[0].split('/').pop()!.replace(/\.[^.]*$/, '')

export const pinPath = (photo: Photo) => `/pin/${encodeURIComponent(photoId(photo))}`

/** Kept in the history entry of a pin page. */
export interface PinState {
  /** a few photos are listed in two albums; this says which one was tapped */
  album?: string
  /** the list the photo was opened from, so the lightbox steps through it (see saveList) */
  list?: string
  /** phones: the full-screen comments are open (a history entry of their own) */
  comments?: boolean
  /** phones: the full-screen viewer is open (also an entry of its own) */
  viewer?: boolean
}

// The lists themselves are too big for history.state. After a reload they are gone and the pin page
// falls back to the related photos.
const lists = new Map<string, PhotoItem[]>()
const ids = new WeakMap<PhotoItem[], string>()
let next = 0

export function saveList(items: PhotoItem[]): string {
  let id = ids.get(items)
  if (!id) {
    id = `${Date.now()}-${next++}`
    ids.set(items, id)
    lists.set(id, items)
  }
  return id
}

export const getList = (id: string | undefined) => (id ? lists.get(id) : undefined)
