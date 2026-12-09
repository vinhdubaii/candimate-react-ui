import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { Gallery } from '../components/Gallery'
import { ArrowUpRightIcon, SettingsIcon } from '../components/icons'
import { Spinner } from '../components/Spinner'
import { useData, type PhotoItem } from '../data/DataContext'
import { useFavorites } from '../favorites/FavoritesContext'
import { UPLOAD_URL } from '../lib/links'

/** The photos the person saved, newest first (the "Ý tưởng bạn đã lưu" page). On phones this is the Account tab. */
export function Saved() {
  const { user } = useAuth()
  const { status, items } = useData()
  const { map } = useFavorites()

  const saved = useMemo(() => {
    const byUrl = new Map(items.map((it) => [it.photo.url, it]))
    return Object.entries(map)
      .map(([url, ts]) => ({ item: byUrl.get(url), ts }))
      .filter((x): x is { item: PhotoItem; ts: number } => Boolean(x.item))
      .sort((a, b) => b.ts - a.ts)
      .map((x) => x.item)
  }, [items, map])

  return (
    <div className="page">
      <header className="saved-head">
        <Avatar size={64} />
        <div className="saved-who">
          <strong>{user?.name}</strong>
          <span className="muted">{user?.email}</span>
        </div>
        <div className="saved-actions">
          <a className="btn" href={UPLOAD_URL} target="_blank" rel="noopener noreferrer">
            <ArrowUpRightIcon size={16} />
            <span>Upload ảnh</span>
          </a>
          <Link to="/settings" className="icon-btn only-mobile" aria-label="Cài đặt">
            <SettingsIcon size={22} />
          </Link>
        </div>
      </header>

      <h1 className="page-title">Ý tưởng bạn đã lưu</h1>

      {status === 'loading' ? (
        <div className="page-status">
          <Spinner />
        </div>
      ) : saved.length === 0 ? (
        <p className="empty">Chưa có ảnh nào được lưu. Bấm "Lưu" trên một ảnh để thêm vào đây nhé.</p>
      ) : (
        <Gallery items={saved} />
      )}
    </div>
  )
}
