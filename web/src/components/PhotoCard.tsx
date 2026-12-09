import { memo, useEffect, useRef, useState } from 'react'
import type { Photo } from '../data/types'
import { cachedRatio, measureRatio, type Ratio } from '../lib/aspect'
import { observeOnce } from '../lib/inView'

interface Props {
  photo: Photo
  index: number
  onOpen: (index: number) => void
}

/** Photos are only measured and loaded once they are close to the screen, so a 600-photo album doesn't download everything at once. */
export const PhotoCard = memo(function PhotoCard({ photo, index, onOpen }: Props) {
  const ref = useRef<HTMLButtonElement>(null)
  const [ratio, setRatio] = useState<Ratio | undefined>(() => cachedRatio(photo.url))
  const [near, setNear] = useState(index < 12)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (near || !ref.current) return
    return observeOnce(ref.current, () => setNear(true))
  }, [near])

  useEffect(() => {
    if (!near || ratio) return
    let alive = true
    measureRatio(photo.url).then((r) => alive && setRatio(r))
    return () => {
      alive = false
    }
  }, [near, ratio, photo.url])

  return (
    <button
      ref={ref}
      type="button"
      className="photo-card"
      data-loaded={loaded || undefined}
      style={{ aspectRatio: ratio ? `${ratio.w} / ${ratio.h}` : '4 / 5' }}
      aria-label={photo.name}
      onClick={() => onOpen(index)}
    >
      {near && ratio && (
        <img src={photo.url} alt="" decoding="async" onLoad={() => setLoaded(true)} />
      )}
      <span className="photo-name">{photo.name}</span>
    </button>
  )
})
