import { useEffect, useState } from 'react'
import { Button, Switch } from 'glisse'
import { useAuth } from '../auth/AuthContext'
import { LogOutIcon } from '../components/icons'
import { ResponsivePanel } from '../components/ResponsivePanel'
import { fetchWallpapers } from '../data/api'
import { useIsMobile } from '../lib/useMediaQuery'
import { useSettings } from '../settings/SettingsContext'
import { usePanels } from './PanelsContext'

function Row({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="setting-row">
      <div>
        <div>{label}</div>
        {hint && <small>{hint}</small>}
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function WallpaperPicker() {
  const { wallpaperChoice, set } = useSettings()
  const [files, setFiles] = useState<string[] | null>(null)
  useEffect(() => {
    let alive = true
    fetchWallpapers()
      .then((l) => alive && setFiles(l))
      .catch(() => alive && setFiles([]))
    return () => {
      alive = false
    }
  }, [])
  if (!files) return null
  if (files.length === 0) return <p className="panel-empty">Chưa có ảnh nền nào.</p>
  return (
    <div className="wallpaper-grid" role="radiogroup" aria-label="Ảnh nền">
      <button
        type="button"
        role="radio"
        aria-checked={wallpaperChoice === ''}
        className="wallpaper-item wallpaper-random"
        onClick={() => set('wallpaperChoice', '')}
      >
        Ngẫu nhiên
      </button>
      {files.map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={wallpaperChoice === f}
          aria-label={f}
          className="wallpaper-item"
          onClick={() => set('wallpaperChoice', f)}
        >
          <img src={`/themes/${f}`} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  )
}

function SettingsBody() {
  const s = useSettings()
  const { signOut } = useAuth()
  const mobile = useIsMobile()
  return (
    <>
      <Row label="Chế độ tối" checked={s.dark} onChange={(v) => s.set('dark', v)} />
      <Row label="Tự phát nhạc" hint="Bắt đầu khi bạn chạm vào trang lần đầu" checked={s.autoplay} onChange={(v) => s.set('autoplay', v)} />
      <Row label="Thanh bên phía phải" checked={s.sidebarRight} onChange={(v) => s.set('sidebarRight', v)} />
      {!mobile && (
        <Row label="Tự ẩn thanh bên" hint="Rê chuột vào mép màn hình để hiện lại" checked={s.autoHideSidebar} onChange={(v) => s.set('autoHideSidebar', v)} />
      )}
      <Row label="Tiết kiệm hiệu năng" hint="Tắt ảnh nền và hiệu ứng kính" checked={s.perfSaver} onChange={(v) => s.set('perfSaver', v)} />

      <h3 className="panel-subtitle">Ảnh nền</h3>
      <WallpaperPicker />

      <p>
        <a href="/policies.html" target="_blank" rel="noopener noreferrer">
          Về dự án này
        </a>
      </p>
      <Button destructive icon={<LogOutIcon size={16} />} onClick={() => void signOut()}>
        Đăng xuất
      </Button>
    </>
  )
}

export function SettingsPanel() {
  const { panel, close } = usePanels()
  const open = panel === 'settings'
  return (
    <ResponsivePanel open={open} onOpenChange={(o) => !o && close()} title="Cài đặt">
      {open && <SettingsBody />}
    </ResponsivePanel>
  )
}
