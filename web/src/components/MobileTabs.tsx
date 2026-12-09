import { useLocation, useNavigate } from 'react-router-dom'
import { TabBar } from 'glisse'
import { HomeIcon, SearchIcon, UserIcon } from './icons'

const hidden = (text: string) => <span className="sr-only">{text}</span>

/** Phones: three icons on a floating glass bar, as in Pinterest. */
export function MobileTabs() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const active =
    pathname.startsWith('/search') || pathname.startsWith('/albums')
      ? 'search'
      : pathname.startsWith('/saved') || pathname.startsWith('/settings')
        ? 'account'
        : 'home'
  const items = [
    { value: 'home', label: hidden('Trang chủ'), icon: <HomeIcon size={26} /> },
    { value: 'search', label: hidden('Tìm kiếm'), icon: <SearchIcon size={26} /> },
    { value: 'account', label: hidden('Tài khoản'), icon: <UserIcon size={26} /> },
  ]
  const to: Record<string, string> = { home: '/', search: '/search', account: '/saved' }
  return (
    <nav className="tabbar-wrap" aria-label="Điều hướng chính">
      <TabBar items={items} value={active} onValueChange={(v) => navigate(to[v])} />
    </nav>
  )
}
