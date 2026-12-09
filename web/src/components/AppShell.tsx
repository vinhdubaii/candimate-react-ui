import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useIsMobile } from '../lib/useMediaQuery'
import { Lightbox } from './Lightbox'
import { MobileTabs } from './MobileTabs'
import { Rail } from './Rail'
import { SettingsFlyout } from './SettingsFlyout'
import { Slideshow } from './Slideshow'
import { TopBar } from './TopBar'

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
  return (
    <div className="app-mobile">
      <main className="app-main">
        <Outlet />
      </main>
      <MobileTabs />
    </div>
  )
}

export function AppShell() {
  const mobile = useIsMobile()
  return (
    <>
      {mobile ? <MobileShell /> : <DesktopShell />}
      <Lightbox />
      <Slideshow />
    </>
  )
}
