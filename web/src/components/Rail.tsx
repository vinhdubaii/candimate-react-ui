import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useSettings } from '../settings/SettingsContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'
import { UPLOAD_URL } from '../lib/links'
import { BookmarkIcon, HomeIcon, PlusIcon, SearchIcon, SettingsIcon, SlideshowIcon } from './icons'

interface Props {
  flyoutOpen: boolean
  onToggleFlyout: () => void
}

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="rail-item" data-tip={label}>
      {children}
    </span>
  )
}

/** Desktop navigation: a thin column of icons down the left edge, as Pinterest has. */
export function Rail({ flyoutOpen, onToggleFlyout }: Props) {
  const { dark } = useSettings()
  const { pathname } = useLocation()
  const startSlideshow = useStartSlideshow()
  const searching = pathname.startsWith('/search') || pathname.startsWith('/albums')

  return (
    <nav className="rail" aria-label="Điều hướng chính">
      <NavLink to="/" className="rail-logo" aria-label="Candimate">
        <img src={dark ? '/icons/logo-dark.png' : '/icons/logo-light.png'} alt="" width={32} height={32} />
      </NavLink>

      <Tip label="Trang chủ">
        <NavLink to="/" end className="rail-btn" aria-label="Trang chủ">
          <HomeIcon size={24} />
        </NavLink>
      </Tip>
      <Tip label="Tìm kiếm">
        <NavLink to="/search" className="rail-btn" data-active={searching || undefined} aria-label="Tìm kiếm">
          <SearchIcon size={24} />
        </NavLink>
      </Tip>
      <Tip label="Trình chiếu">
        <button type="button" className="rail-btn" aria-label="Trình chiếu" onClick={startSlideshow}>
          <SlideshowIcon size={24} />
        </button>
      </Tip>
      <Tip label="Upload ảnh">
        <a className="rail-btn" href={UPLOAD_URL} target="_blank" rel="noopener noreferrer" aria-label="Upload ảnh">
          <PlusIcon size={24} />
        </a>
      </Tip>
      <Tip label="Đã lưu">
        <NavLink to="/saved" className="rail-btn" aria-label="Đã lưu">
          <BookmarkIcon size={24} />
        </NavLink>
      </Tip>

      <span className="rail-spacer" />

      <Tip label="Cài đặt và Hỗ trợ">
        <button
          type="button"
          className="rail-btn"
          data-active={flyoutOpen || undefined}
          aria-label="Cài đặt và Hỗ trợ"
          aria-expanded={flyoutOpen}
          onClick={onToggleFlyout}
        >
          <SettingsIcon size={24} />
        </button>
      </Tip>
    </nav>
  )
}
