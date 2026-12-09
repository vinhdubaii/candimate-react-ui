import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  TabBar,
} from 'glisse'
import { useIsMobile } from '../lib/useMediaQuery'
import { AccountPanel, UPLOAD_URL } from '../panels/AccountPanel'
import { MusicPanel } from '../panels/MusicPanel'
import { usePanels, type PanelName } from '../panels/PanelsContext'
import { SearchPanel } from '../panels/SearchPanel'
import { SettingsPanel } from '../panels/SettingsPanel'
import { useSettings } from '../settings/SettingsContext'
import { useStartSlideshow } from '../slideshow/SlideshowContext'
import { Lightbox } from './Lightbox'
import { Slideshow } from './Slideshow'
import { AlbumsIcon, HomeIcon, MusicIcon, SearchIcon, SlideshowIcon, UploadIcon, UserIcon } from './icons'

interface AutoHide {
  hidden: boolean
  reveal: () => void
  scheduleHide: () => void
  /** event handlers for a wrapper around the sidebar: they only react to events on the rail itself */
  bind: {
    onPointerOver: (e: PointerEvent<HTMLElement>) => void
    onPointerOut: (e: PointerEvent<HTMLElement>) => void
    onFocusCapture: (e: FocusEvent<HTMLElement>) => void
    onBlurCapture: (e: FocusEvent<HTMLElement>) => void
  }
}

const RAIL = '.lg-sidebar-panel'
const onRail = (t: EventTarget | null) => t instanceof Element && t.closest(RAIL) !== null
// Only keyboard focus keeps the rail out: a mouse click that returns focus to a rail button when a panel closes shouldn't.
const keyboardFocus = (t: EventTarget | null) => t instanceof Element && t.matches(':focus-visible')

/**
 * Desktop only, like before: the rail slides away and comes back when the pointer (or keyboard
 * focus) reaches the edge. It stays put while any panel is open.
 */
function useAutoHide(enabled: boolean, holdOpen: boolean): AutoHide {
  const [revealed, setRevealed] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const reveal = useCallback(() => {
    window.clearTimeout(timer.current)
    setRevealed(true)
  }, [])
  const scheduleHide = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setRevealed(false), 400)
  }, [])

  // once the last panel closes, let the rail tuck away again unless the pointer is on it
  useEffect(() => {
    if (enabled && !holdOpen) scheduleHide()
  }, [enabled, holdOpen, scheduleHide])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const bind: AutoHide['bind'] = {
    onPointerOver: (e) => onRail(e.target) && reveal(),
    onPointerOut: (e) => onRail(e.target) && !onRail(e.relatedTarget) && scheduleHide(),
    onFocusCapture: (e) => onRail(e.target) && keyboardFocus(e.target) && reveal(),
    onBlurCapture: (e) => onRail(e.target) && !onRail(e.relatedTarget) && scheduleHide(),
  }
  return { hidden: enabled && !revealed && !holdOpen, reveal, scheduleHide, bind }
}

function DesktopNav() {
  const { panel, toggle } = usePanels()
  const { dark, sidebarRight } = useSettings()
  const { pathname } = useLocation()
  const startSlideshow = useStartSlideshow()

  const action = (name: PanelName, label: string, icon: ReactNode) => (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip={label} isActive={panel === name} onClick={() => toggle(name)}>
        {icon}
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )

  return (
    <Sidebar
      collapsible="icon"
      side={sidebarRight ? 'end' : 'start'}
      aria-label="Điều hướng chính"
    >
      <SidebarHeader>
        <img
          className="brand-mark"
          src={dark ? '/darkmode-icon.png' : '/lightmode-icon.png'}
          alt="Candimate"
          width={28}
          height={28}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Trang chủ" isActive={pathname === '/' && panel === null} render={<NavLink to="/" end />}>
                  <HomeIcon />
                  <span>Trang chủ</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {action('search', 'Tìm kiếm', <SearchIcon />)}
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Albums"
                  isActive={pathname.startsWith('/albums') && panel === null}
                  render={<NavLink to="/albums" />}
                >
                  <AlbumsIcon />
                  <span>Albums</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Trình chiếu" onClick={startSlideshow}>
                  <SlideshowIcon />
                  <span>Trình chiếu</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Upload ảnh"
                  render={<a href={UPLOAD_URL} target="_blank" rel="noopener noreferrer" />}
                >
                  <UploadIcon />
                  <span>Upload ảnh</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {action('music', 'Nhạc nền', <MusicIcon />)}
              {action('account', 'Tài khoản', <UserIcon />)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

function MobileTabs() {
  const { panel, toggle, close } = usePanels()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const items = [
    { value: 'home', label: 'Trang chủ', icon: <HomeIcon /> },
    { value: 'albums', label: 'Albums', icon: <AlbumsIcon /> },
    { value: 'search', label: 'Tìm kiếm', icon: <SearchIcon /> },
    { value: 'music', label: 'Nhạc', icon: <MusicIcon /> },
    { value: 'account', label: 'Tài khoản', icon: <UserIcon /> },
  ]
  // The Settings sheet is opened from Account, so Account stays the lit tab for both.
  const active = panel === 'settings' ? 'account' : (panel ?? (pathname.startsWith('/albums') ? 'albums' : 'home'))
  return (
    <nav className="tabbar-wrap" aria-label="Điều hướng chính">
      <TabBar
        items={items}
        value={active}
        onValueChange={(v) => {
          if (v === 'home' || v === 'albums') {
            close()
            navigate(v === 'home' ? '/' : '/albums')
          } else {
            toggle(v as PanelName)
          }
        }}
      />
    </nav>
  )
}

export function AppShell() {
  const mobile = useIsMobile()
  const { sidebarRight, autoHideSidebar } = useSettings()
  const { panel } = usePanels()
  const autoHideOn = autoHideSidebar && !mobile
  const autoHide = useAutoHide(autoHideOn, panel !== null)
  const nav = <DesktopNav />
  const content = (
    <SidebarInset className="app-main">
      <Outlet />
    </SidebarInset>
  )
  return (
    <>
      {/* display: contents keeps the layout as it was; the wrapper only carries the auto-hide state */}
      <div
        className="shell"
        data-nav-hidden={autoHideOn && autoHide.hidden ? '' : undefined}
        data-nav-side={sidebarRight ? 'end' : 'start'}
        {...(autoHideOn ? autoHide.bind : {})}
      >
        <SidebarProvider defaultOpen={false}>
          {!mobile && !sidebarRight && nav}
          {content}
          {!mobile && sidebarRight && nav}
        </SidebarProvider>
      </div>
      {/* a thin strip on the screen edge; it stays mounted so leaving it can start the hide timer */}
      {autoHideOn && (
        <div
          className="nav-edge"
          data-side={sidebarRight ? 'end' : 'start'}
          aria-hidden="true"
          onPointerEnter={autoHide.reveal}
          onPointerLeave={autoHide.scheduleHide}
        />
      )}
      {mobile && <MobileTabs />}
      <SearchPanel />
      <MusicPanel />
      <AccountPanel />
      <SettingsPanel />
      <Lightbox />
      <Slideshow />
    </>
  )
}
