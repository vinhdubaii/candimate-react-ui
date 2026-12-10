import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { LogOutIcon } from '../components/icons'
import { useSettings, type ThemeChoice } from '../settings/SettingsContext'

export function Settings() {
  return (
    <div className="page settings">
      <nav className="settings-nav" aria-label="Cài đặt">
        <NavLink to="/settings" end>
          Hồ sơ
        </NavLink>
        <NavLink to="/settings/display">Cài đặt hiển thị</NavLink>
      </nav>
      <section className="settings-body">
        <Outlet />
      </section>
    </div>
  )
}

/** Read-only: name, email and picture all come from the Google account that signed in. */
export function ProfileSettings() {
  const { user, signOut } = useAuth()
  return (
    <>
      <h1>Hồ sơ</h1>
      <p className="muted">Thông tin lấy từ tài khoản Google bạn đã dùng để đăng nhập.</p>
      <div className="field-label">Ảnh</div>
      <Avatar size={72} />
      <div className="field">
        <span>Tên</span>
        <div>{user?.name}</div>
      </div>
      <div className="field">
        <span>Email</span>
        <div>{user?.email}</div>
      </div>
      <p>
        <a className="link" href="/policies.html" target="_blank" rel="noopener noreferrer">
          Về dự án này
        </a>
      </p>
      <button type="button" className="btn btn-danger" onClick={() => void signOut()}>
        <LogOutIcon size={16} />
        <span>Đăng xuất</span>
      </button>
    </>
  )
}

const THEMES: { value: ThemeChoice; label: string; hint?: string }[] = [
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
  { value: 'auto', label: 'Tự động', hint: 'Phù hợp với cài đặt thiết bị' },
]

export function DisplaySettings() {
  const { theme, perfSaver, set } = useSettings()
  return (
    <>
      <h1>Cài đặt hiển thị</h1>
      <p className="muted">Quản lý cài đặt hiển thị và tùy chọn xem</p>

      <h2>Giao diện</h2>
      <fieldset className="radios">
        <legend>Chủ đề</legend>
        {THEMES.map((t) => (
          <label key={t.value}>
            <input type="radio" name="theme" checked={theme === t.value} onChange={() => set('theme', t.value)} />
            <span>{t.label}</span>
            {t.hint && <small>{t.hint}</small>}
          </label>
        ))}
      </fieldset>

      <h2>Hiệu năng</h2>
      <div className="setting-row">
        <div>
          <div id="perf-label">Tiết kiệm hiệu năng</div>
          <small className="muted">Tắt hiệu ứng kính ở ô tìm kiếm và thanh tab</small>
        </div>
        <button
          type="button"
          role="switch"
          className="switch"
          aria-checked={perfSaver}
          aria-labelledby="perf-label"
          onClick={() => set('perfSaver', !perfSaver)}
        />
      </div>
    </>
  )
}
