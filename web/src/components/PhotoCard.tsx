import { memo, useEffect, useRef, useState } from 'react'
import type { PhotoItem } from '../data/DataContext'
import { cachedRatio, measureRatio, type Ratio } from '../lib/aspect'
import { downloadPhoto } from '../lib/download'
import { observeOnce } from '../lib/inView'
import { useDismiss } from '../lib/useDismiss'
import { BookmarkIcon, DownloadIcon, MoreIcon } from './icons'

interface Props {
  item: PhotoItem
  index: number
  saved: boolean
  onOpen: (index: number) => void
  onSave: (url: string) => void
  /** leave out where the card is already inside its album */
  onAlbum?: (albumId: string) => void
}

/**
 * One pin. Photos are only measured and loaded once they are close to the screen, so a 600-photo
 * album doesn't download everything at once. The cards are memoised: saving one photo re-renders only that card.
 */
export const PhotoCard = memo(function PhotoCard({ item, index, saved, onOpen, onSave, onAlbum }: Props) {
  const { photo, album } = item
  const ref = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const [ratio, setRatio] = useState<Ratio | undefined>(() => cachedRatio(photo.url))
  const [near, setNear] = useState(index < 12)
  const [loaded, setLoaded] = useState(false)
  const [menu, setMenu] = useState(false)
  const [up, setUp] = useState(false) // open the menu above the button when there is no room below
  useDismiss(menu, footRef, () => setMenu(false))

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

  const download = () => void downloadPhoto(photo.full || photo.url, photo.name + '.jpg')

  return (
    <div className="pin" ref={ref}>
      <div
        className="pin-media"
        data-loaded={loaded || undefined}
        style={{ aspectRatio: ratio ? `${ratio.w} / ${ratio.h}` : '4 / 5' }}
      >
        <button type="button" className="pin-open" aria-label={photo.name} onClick={() => onOpen(index)}>
          {near && ratio && <img src={photo.url} alt="" decoding="async" onLoad={() => setLoaded(true)} />}
        </button>
        <button
          type="button"
          className="pin-save"
          aria-pressed={saved}
          data-saved={saved || undefined}
          onClick={() => onSave(photo.url)}
        >
          {saved ? 'Đã lưu' : 'Lưu'}
        </button>
        <button type="button" className="pin-dl" aria-label="Tải ảnh xuống" onClick={download}>
          <DownloadIcon size={18} />
        </button>
      </div>

      <div className="pin-foot" ref={footRef}>
        <button
          type="button"
          className="pin-more"
          aria-label="Thêm tuỳ chọn"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={(e) => {
            setUp(window.innerHeight - e.currentTarget.getBoundingClientRect().bottom < 170)
            setMenu((o) => !o)
          }}
        >
          <MoreIcon size={20} />
        </button>
        {menu && (
          <div className="menu" role="menu" data-up={up || undefined}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSave(photo.url)
                setMenu(false)
              }}
            >
              <BookmarkIcon size={18} filled={saved} />
              {saved ? 'Bỏ lưu' : 'Lưu'}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                download()
                setMenu(false)
              }}
            >
              <DownloadIcon size={18} />
              Tải ảnh xuống
            </button>
            {onAlbum && (
              <button type="button" role="menuitem" onClick={() => onAlbum(album.id)}>
                <span className="menu-emoji" aria-hidden="true">
                  {album.emoji}
                </span>
                Đến album
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
})
