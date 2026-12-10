import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Gallery } from '../components/Gallery'
import { ChevronLeftIcon, SlideshowIcon } from '../components/icons'
import { Spinner } from '../components/Spinner'
import { useData } from '../data/DataContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'

export function AlbumView() {
  const { id } = useParams()
  const { status, albums } = useData()
  const startSlideshow = useStartSlideshow()
  const album = albums.find((a) => a.id === id)
  const items = useMemo(() => album?.photos.map((photo) => ({ photo, album })) ?? [], [album])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (status === 'loading') {
    return (
      <div className="page-status">
        <Spinner />
      </div>
    )
  }
  if (!album) {
    return (
      <div className="page">
        <p className="empty">Không tìm thấy album này.</p>
        <Link to="/search" className="link">
          ← Về danh sách album
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="album-header">
        <Link to="/search" className="icon-btn" aria-label="Quay lại">
          <ChevronLeftIcon size={22} />
        </Link>
        <div className="album-heading">
          <h1>
            {album.emoji} {album.title}
          </h1>
          <span className="muted">
            {album.date} · {album.photos.length} ảnh
          </span>
        </div>
        <button type="button" className="btn" onClick={startSlideshow}>
          <SlideshowIcon size={18} />
          <span>Trình chiếu</span>
        </button>
      </header>
      <Gallery key={album.id} items={items} inAlbum />
    </div>
  )
}
