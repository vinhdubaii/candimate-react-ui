import { useMemo } from 'react'
import { Button } from 'glisse'
import { useAuth } from '../auth/AuthContext'
import { SettingsIcon, UploadIcon } from '../components/icons'
import { ResponsivePanel } from '../components/ResponsivePanel'
import { albumLabel, useData, type PhotoItem } from '../data/DataContext'
import { useFavorites } from '../favorites/FavoritesContext'
import { useViewer } from '../viewer/ViewerContext'
import { usePanels } from './PanelsContext'

export const UPLOAD_URL = 'https://tally.so/r/xXZWEJ'

interface DayGroup {
  label: string
  entries: { item: PhotoItem; flatIndex: number }[]
}

function AccountBody() {
  const { user } = useAuth()
  const { items } = useData()
  const { map } = useFavorites()
  const viewer = useViewer()
  const panels = usePanels()

  const { groups, flat } = useMemo(() => {
    const byUrl = new Map(items.map((it) => [it.photo.url, it]))
    const saved = Object.entries(map)
      .map(([url, ts]) => ({ item: byUrl.get(url), ts }))
      .filter((x): x is { item: PhotoItem; ts: number } => Boolean(x.item))
      .sort((a, b) => b.ts - a.ts) // newest first

    const groups: DayGroup[] = []
    const byDay = new Map<string, DayGroup>()
    saved.forEach(({ item, ts }, flatIndex) => {
      const d = new Date(ts)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      let g = byDay.get(key)
      if (!g) {
        g = { label: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }), entries: [] }
        byDay.set(key, g)
        groups.push(g)
      }
      g.entries.push({ item, flatIndex })
    })
    return { groups, flat: saved.map((s) => s.item) }
  }, [items, map])

  return (
    <>
      <div className="account-head">
        {user?.avatarUrl ? (
          <img className="avatar" src={user.avatarUrl} alt="" referrerPolicy="no-referrer" width={52} height={52} />
        ) : (
          <span className="avatar avatar-fallback" aria-hidden="true">
            {user?.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="account-who">
          <strong>{user?.name}</strong>
          <span>{user?.email}</span>
        </div>
        <Button
          icon={<SettingsIcon />}
          aria-label="Cài đặt"
          onClick={() => panels.open('settings')}
        />
      </div>

      <Button
        icon={<UploadIcon size={16} />}
        onClick={() => window.open(UPLOAD_URL, '_blank', 'noopener,noreferrer')}
      >
        Upload ảnh
      </Button>

      <h3 className="panel-subtitle">Ảnh yêu thích</h3>
      {groups.length === 0 ? (
        <p className="panel-empty">
          Chưa có ảnh yêu thích nào. Bấm biểu tượng Bookmark khi xem ảnh để lưu vào đây nhé.
        </p>
      ) : (
        groups.map((g) => (
          <section key={g.label} className="fav-day">
            <h4>{g.label}</h4>
            <ul className="fav-grid">
              {g.entries.map(({ item, flatIndex }) => (
                <li key={item.photo.url}>
                  <button
                    type="button"
                    className="fav-item"
                    title={`${item.photo.name} · ${albumLabel(item.album)}`}
                    onClick={() => viewer.open(flat, flatIndex)}
                  >
                    <img src={item.photo.url} alt={item.photo.name} loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

export function AccountPanel() {
  const { panel, close } = usePanels()
  const open = panel === 'account'
  return (
    <ResponsivePanel open={open} onOpenChange={(o) => !o && close()} title="Tài khoản">
      {open && <AccountBody />}
    </ResponsivePanel>
  )
}
