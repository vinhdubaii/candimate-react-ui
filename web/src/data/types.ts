export interface Photo {
  /** thumbnail (about 800px wide) */
  url: string
  /** full-size image */
  full: string
  name: string
  /** shape of the photo, filled in by scripts/add-sizes.mjs; only the ratio w/h is used */
  w?: number
  h?: number
}

/** One row of data/<year>/index.json */
export interface AlbumSummary {
  file: string
  emoji: string
  title: string
  date: string // dd/mm/yyyy
}
