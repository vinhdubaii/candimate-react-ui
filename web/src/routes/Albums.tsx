import { Link } from 'react-router-dom'
import { Glass, Spinner } from 'glisse'
import { useData } from '../data/DataContext'

export function Albums() {
  const { status, albums } = useData()
  return (
    <div className="page">
      <Glass className="page-title">
        <h1>Albums</h1>
      </Glass>
      {status === 'loading' && (
        <div className="page-status">
          <Spinner size="lg" aria-label="Đang tải" />
        </div>
      )}
      {status === 'error' && <p className="panel-empty">Không tải được danh sách album.</p>}
      <ul className="albums-grid">
        {albums.map((a) => (
          <li key={a.id}>
            <Link to={`/albums/${a.id}`} className="album-link">
              <Glass interactive className="album-card">
                <div className="album-covers">
                  {a.photos.slice(0, 3).map((p) => (
                    <img key={p.url} src={p.url} alt="" loading="lazy" decoding="async" />
                  ))}
                </div>
                <div className="album-card-info">
                  <strong>
                    {a.emoji} {a.title}
                  </strong>
                  <span>
                    {a.date} · {a.photos.length} ảnh
                  </span>
                </div>
              </Glass>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
