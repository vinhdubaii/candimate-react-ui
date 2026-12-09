import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Glass, Spinner } from 'glisse'
import { Gallery } from '../components/Gallery'
import { ChevronLeftIcon, SlideshowIcon } from '../components/icons'
import { useData } from '../data/DataContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'

export function AlbumView() {
  const { id } = useParams()
  const { status, albums } = useData()
  const navigate = useNavigate()
  const startSlideshow = useStartSlideshow()
  const album = albums.find((a) => a.id === id)
  const items = useMemo(() => album?.photos.map((photo) => ({ photo, album })) ?? [], [album])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (status === 'loading') {
    return (
      <div className="page-status">
        <Spinner size="lg" aria-label="Đang tải" />
      </div>
    )
  }
  if (!album) {
    return (
      <div className="page">
        <p className="panel-empty">Không tìm thấy album này.</p>
        <Link to="/albums">← Về danh sách album</Link>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="album-header">
        <Button icon={<ChevronLeftIcon size={16} />} onClick={() => navigate('/albums')}>
          Albums
        </Button>
        <Glass className="album-heading">
          <h1>
            {album.emoji} {album.title}
          </h1>
          <span>
            {album.date} · {album.photos.length} ảnh
          </span>
        </Glass>
        <Button icon={<SlideshowIcon size={18} />} aria-label="Trình chiếu album" onClick={startSlideshow} />
      </header>
      <Gallery items={items} />
    </div>
  )
}
