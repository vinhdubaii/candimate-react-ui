import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { UPLOAD_URL } from '../lib/links'
import { useDismiss } from '../lib/useDismiss'
import { Avatar } from './Avatar'
import { ArrowUpRightIcon, BookmarkIcon, ChevronDownIcon, LogOutIcon, SettingsIcon } from './icons'
import { SearchBox } from './SearchBox'

function AvatarMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, ref, close)

  return (
    <div className="avatar-menu" ref={ref}>
      <button
        type="button"
        className="avatar-btn"
        aria-label="Tài khoản"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar size={32} />
        <ChevronDownIcon size={16} />
      </button>
      {open && (
        <div className="menu menu-right" role="menu">
          <div className="menu-user">
            <Avatar size={44} />
            <div className="menu-user-info">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          <Link to="/saved" role="menuitem" onClick={close}>
            <BookmarkIcon size={18} />
            Đã lưu
          </Link>
          <Link to="/settings" role="menuitem" onClick={close}>
            <SettingsIcon size={18} />
            Cài đặt
          </Link>
          <a href={UPLOAD_URL} target="_blank" rel="noopener noreferrer" role="menuitem" onClick={close}>
            <ArrowUpRightIcon size={18} />
            Upload ảnh
          </a>
          <button type="button" role="menuitem" onClick={() => void signOut()}>
            <LogOutIcon size={18} />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}

/** Desktop: the search field across the top, and the account menu. */
export function TopBar() {
  return (
    <header className="topbar">
      <SearchBox />
      <AvatarMenu />
    </header>
  )
}
