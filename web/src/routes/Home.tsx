import { Gallery } from '../components/Gallery'
import { SlideshowIcon } from '../components/icons'
import { Spinner } from '../components/Spinner'
import { useData } from '../data/DataContext'
import { useSettings } from '../settings/SettingsContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'

export function Home() {
  const { status, shuffled } = useData()
  const { dark } = useSettings()
  const startSlideshow = useStartSlideshow()

  return (
    <div className="page">
      <header className="page-head">
        <div className="brand-row only-mobile">
          <img src={dark ? '/icons/logo-dark.png' : '/icons/logo-light.png'} alt="" width={32} height={32} />
          <span>Candimate</span>
        </div>
        <h1 className="page-tab only-desktop">Tất cả</h1>
        <button type="button" className="btn" onClick={startSlideshow}>
          <SlideshowIcon size={18} />
          <span>Trình chiếu</span>
        </button>
      </header>
      {status === 'loading' && (
        <div className="page-status">
          <Spinner label="Đang tải ảnh" />
        </div>
      )}
      {status === 'error' && <p className="empty">Không tải được ảnh. Thử tải lại trang nhé.</p>}
      {status === 'ready' && <Gallery items={shuffled} />}
    </div>
  )
}
