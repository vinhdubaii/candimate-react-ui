import { useDeferredValue, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRightIcon } from '../components/icons'
import { Gallery } from '../components/Gallery'
import { SearchBox } from '../components/SearchBox'
import { Spinner } from '../components/Spinner'
import { useData } from '../data/DataContext'
import { matchesName } from '../lib/search'
import { useIsMobile } from '../lib/useMediaQuery'

/** Search and Albums in one place: type to find photos by name, or pick an album below the field. */
export function Search() {
  const [params] = useSearchParams()
  const q = useDeferredValue((params.get('q') ?? '').trim().toLowerCase())
  const { status, albums, items } = useData()
  const mobile = useIsMobile()

  const hits = useMemo(() => (q ? items.filter((it) => matchesName(it.photo.name, q)) : []), [items, q])

  return (
    <div className="page">
      {/* on desktop the field lives in the top bar, so only one is ever mounted */}
      {mobile && (
        <div className="search-head">
          <SearchBox />
        </div>
      )}

      {q ? (
        status === 'loading' ? (
          <div className="page-status">
            <Spinner />
          </div>
        ) : hits.length === 0 ? (
          <p className="empty">Không tìm thấy 😔</p>
        ) : (
          <>
            <p className="muted result-count">{hits.length} kết quả</p>
            <Gallery key={q} items={hits} />
          </>
        )
      ) : (
        <>
          {status === 'loading' && (
            <div className="page-status">
              <Spinner />
            </div>
          )}
          {status === 'error' && <p className="empty">Không tải được danh sách album.</p>}
          {albums.map((a) => (
            <section key={a.id} className="album-row">
              <Link to={`/albums/${a.id}`} className="album-row-head">
                <div>
                  <span className="muted">
                    {a.date} · {a.photos.length} ảnh
                  </span>
                  <h2>
                    {a.emoji} {a.title}
                  </h2>
                </div>
                <span className="icon-btn" aria-hidden="true">
                  <ChevronRightIcon size={20} />
                </span>
              </Link>
              {a.photos.length > 0 && (
                <Link to={`/albums/${a.id}`} className="album-strip" aria-label={`Mở album ${a.title}`} tabIndex={-1}>
                  {a.photos.slice(0, 4).map((p) => (
                    <img key={p.url} src={p.url} alt="" loading="lazy" decoding="async" />
                  ))}
                </Link>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  )
}
