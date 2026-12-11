import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { PhotoItem } from '../../data/DataContext'
import { useFavorites } from '../../favorites/FavoritesContext'
import { downloadPhoto } from '../../lib/download'
import { useDismiss } from '../../lib/useDismiss'
import type { Social } from '../../social/useSocial'
import { CommentIcon, DownloadIcon, HeartIcon, MoreIcon, ShareIcon } from '../icons'

interface Props {
  item: PhotoItem
  social: Social
  /** phones show the number of comments beside the bubble */
  showCommentCount: boolean
  onLike: () => void
  onComment: () => void
  onShare: () => void
}

/** ♡ 💬 share ⋯ and "Lưu". */
export function PinActions({ item, social, showCommentCount, onLike, onComment, onShare }: Props) {
  const { photo, album } = item
  const { isFavorite, toggle } = useFavorites()
  const saved = isFavorite(photo.url)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useDismiss(
    menu,
    menuRef,
    useCallback(() => setMenu(false), []),
  )

  return (
    <div className="pin-actions">
      <button
        type="button"
        className="pin-action"
        data-liked={social.liked || undefined}
        aria-label={social.liked ? 'Bỏ tim' : 'Thả tim'}
        aria-pressed={social.liked}
        disabled={!social.likeReady}
        onClick={onLike}
      >
        <HeartIcon size={24} filled={social.liked} />
        {social.likes !== null && <span>{social.likes}</span>}
      </button>
      <button type="button" className="pin-action" aria-label="Nhận xét" onClick={onComment}>
        <CommentIcon size={23} />
        {showCommentCount && social.count !== null && <span>{social.count}</span>}
      </button>
      <button type="button" className="pin-action" aria-label="Chia sẻ" onClick={onShare}>
        <ShareIcon size={23} />
      </button>
      <div className="pin-menu" ref={menuRef}>
        <button
          type="button"
          className="pin-action"
          aria-label="Thêm tuỳ chọn"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
        >
          <MoreIcon size={23} />
        </button>
        {menu && (
          <div className="menu" role="menu">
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
            <Link to={`/albums/${album.id}`} role="menuitem">
              <span className="menu-emoji" aria-hidden="true">
                {album.emoji}
              </span>
              Đến album
            </Link>
          </div>
        )}
      </div>
      <button
        type="button"
        className="pin-action-save"
        aria-pressed={saved}
        data-saved={saved || undefined}
        onClick={() => toggle(photo.url)}
      >
        {saved ? 'Đã lưu' : 'Lưu'}
      </button>
    </div>
  )
}
