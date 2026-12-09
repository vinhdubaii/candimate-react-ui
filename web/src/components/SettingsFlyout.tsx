import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { UPLOAD_URL } from '../lib/links'
import { ArrowUpRightIcon, CloseIcon } from './icons'

/** The panel that slides out beside the rail from the gear button ("Cài đặt và Hỗ trợ"). */
export function SettingsFlyout({ onClose }: { onClose: () => void }) {
  const { signOut } = useAuth()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <aside className="flyout" aria-label="Cài đặt và Hỗ trợ">
      <div className="flyout-head">
        <h2>Cài đặt và Hỗ trợ</h2>
        <button type="button" className="icon-btn" aria-label="Đóng" onClick={onClose}>
          <CloseIcon size={20} />
        </button>
      </div>
      <ul className="flyout-list">
        <li>
          <Link to="/settings" onClick={onClose}>
            Cài đặt
          </Link>
        </li>
        <li>
          <Link to="/settings/display" onClick={onClose}>
            Cài đặt hiển thị
          </Link>
        </li>
        <li>
          <a href={UPLOAD_URL} target="_blank" rel="noopener noreferrer">
            Upload ảnh <ArrowUpRightIcon size={16} />
          </a>
        </li>
      </ul>
      <p className="flyout-label">Hỗ trợ</p>
      <ul className="flyout-list">
        <li>
          <a href="/policies.html" target="_blank" rel="noopener noreferrer">
            Về dự án <ArrowUpRightIcon size={16} />
          </a>
        </li>
        <li>
          <button type="button" onClick={() => void signOut()}>
            Đăng xuất
          </button>
        </li>
      </ul>
    </aside>
  )
}
