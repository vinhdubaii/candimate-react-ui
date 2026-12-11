import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useIsMobile } from '../lib/useMediaQuery'
import { useScrollMemory } from '../lib/useScrollMemory'
import { useViewer } from '../viewer/ViewerContext'
import { Lightbox } from './Lightbox'
import { MobileTabs } from './MobileTabs'
import { Rail } from './Rail'
import { SettingsFlyout } from './SettingsFlyout'
import { Slideshow } from './Slideshow'
import { TopBar } from './TopBar'
import { TouchLightbox } from './TouchLightbox'

function DesktopShell() {
  const [flyout, setFlyout] = useState(false)
  const closeFlyout = useCallback(() => setFlyout(false), [])
  return (
    <div className="app" data-flyout={flyout || undefined}>
      <Rail flyoutOpen={flyout} onToggleFlyout={() => setFlyout((o) => !o)} />
      {flyout && <SettingsFlyout onClose={closeFlyout} />}
      <div className="app-body">
        <TopBar />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function MobileShell() {
  const pin = useLocation().pathname.startsWith('/pin/')
  return (
    <div className="app-mobile" data-pin={pin || undefined}>
      <main className="app-main">
        <Outlet />
      </main>
      {!pin && <MobileTabs />}
    </div>
  )
}

export function AppShell() {
  const mobile = useIsMobile()
  const { dismiss } = useViewer()
  const { pathname } = useLocation()
  useScrollMemory()

  // Back or a link while the viewer is open: don't leave it covering the other page.
  const path = useRef(pathname)
  useEffect(() => {
    if (path.current === pathname) return
    path.current = pathname
    dismiss()
  }, [pathname, dismiss])

  return (
    <>
      {mobile ? <MobileShell /> : <DesktopShell />}
      {mobile ? <TouchLightbox /> : <Lightbox />}
      <Slideshow />
    </>
  )
}
