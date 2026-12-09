import { Button, Spinner } from 'glisse'
import { Gallery } from '../components/Gallery'
import { SearchIcon, SlideshowIcon } from '../components/icons'
import { useData } from '../data/DataContext'
import { usePanels } from '../panels/PanelsContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'

export function Home() {
  const { status, shuffled } = useData()
  const panels = usePanels()
  const startSlideshow = useStartSlideshow()

  return (
    <div className="page">
      <header className="page-head">
        <Button className="search-trigger" icon={<SearchIcon size={18} />} onClick={() => panels.open('search')}>
          Tìm ảnh theo tên...
        </Button>
        <Button icon={<SlideshowIcon size={18} />} aria-label="Trình chiếu ngẫu nhiên" onClick={startSlideshow} />
      </header>
      {status === 'loading' && (
        <div className="page-status">
          <Spinner size="lg" aria-label="Đang tải ảnh" />
        </div>
      )}
      {status === 'error' && <p className="panel-empty">Không tải được ảnh. Thử tải lại trang nhé.</p>}
      {status === 'ready' && <Gallery items={shuffled} />}
    </div>
  )
}
