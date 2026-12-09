import { useDeferredValue, useMemo, useState } from 'react'
import { SearchField } from 'glisse'
import { ResponsivePanel } from '../components/ResponsivePanel'
import { albumLabel, useData, type PhotoItem } from '../data/DataContext'
import { useViewer } from '../viewer/ViewerContext'
import { usePanels } from './PanelsContext'

function matches(name: string, q: string, qNum: string): boolean {
  const n = name.toLowerCase()
  if (n.includes(q)) return true
  if (!qNum) return false
  const nameNum = n.replace(/[^0-9]/g, '')
  return Boolean(nameNum) && (parseInt(nameNum, 10) === parseInt(qNum, 10) || nameNum.includes(qNum))
}

function SearchBody() {
  const { items, shuffled } = useData()
  const viewer = useViewer()
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim().toLowerCase())

  const hits = useMemo(() => {
    if (!q) return []
    const qNum = q.replace(/[^0-9]/g, '')
    return items.filter((it) => matches(it.photo.name, q, qNum)).slice(0, 8)
  }, [items, q])

  const suggestions = useMemo(() => shuffled.slice(0, 10), [shuffled])

  // The viewer steps through the whole album the photo belongs to.
  function openPhoto(it: PhotoItem) {
    const inAlbum = it.album.photos.map((photo) => ({ photo, album: it.album }))
    viewer.open(inAlbum, it.album.photos.indexOf(it.photo))
  }

  return (
    <>
      <SearchField
        aria-label="Tìm ảnh theo tên"
        placeholder="Tìm ảnh theo tên..."
        value={query}
        onValueChange={setQuery}
        autoFocus
        autoComplete="off"
      />
      {q ? (
        hits.length === 0 ? (
          <p className="panel-empty">Không tìm thấy 😔</p>
        ) : (
          <ul className="result-list">
            {hits.map((it) => (
              <li key={it.photo.url}>
                <button type="button" className="result-row" onClick={() => openPhoto(it)}>
                  <img src={it.photo.url} alt="" loading="lazy" width={52} height={52} />
                  <span className="result-name">{it.photo.name}</span>
                  <span className="result-album">{albumLabel(it.album)}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <section aria-labelledby="suggest-title">
          <h3 id="suggest-title" className="panel-subtitle">
            Dành cho bạn
          </h3>
          <ul className="suggest-grid">
            {suggestions.map((it) => (
              <li key={it.photo.url}>
                <button type="button" className="suggest-item" onClick={() => openPhoto(it)}>
                  <img src={it.photo.url} alt={it.photo.name} loading="lazy" />
                  <span className="suggest-caption">
                    <span>{albumLabel(it.album)}</span>
                    <strong>{it.photo.name}</strong>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export function SearchPanel() {
  const { panel, close } = usePanels()
  const open = panel === 'search'
  return (
    <ResponsivePanel open={open} onOpenChange={(o) => !o && close()} title="Tìm kiếm">
      {open && <SearchBody />}
    </ResponsivePanel>
  )
}
