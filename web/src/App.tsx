import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { AppShell } from './components/AppShell'
import { Spinner } from './components/Spinner'
import { SlideshowProvider } from './slideshow/SlideshowContext'
import { AlbumView } from './routes/AlbumView'
import { Home } from './routes/Home'
import { PinView } from './routes/PinView'
import { Saved } from './routes/Saved'
import { Search } from './routes/Search'
import { DisplaySettings, ProfileSettings, Settings } from './routes/Settings'

// The login page is the original static /welcome.html (kept as it was), not a React route.
// Both pages share the same Supabase session in localStorage, so signing in there carries over here.
function RequireAuth() {
  const { loading, session } = useAuth()
  const signedOut = !loading && !session
  useEffect(() => {
    if (signedOut) window.location.replace('/welcome.html')
  }, [signedOut])
  if (loading || signedOut) {
    return (
      <div className="center-screen">
        <Spinner />
      </div>
    )
  }
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <SlideshowProvider>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/albums" element={<Navigate to="/search" replace />} />
              <Route path="/albums/:id" element={<AlbumView />} />
              <Route path="/pin/:id" element={<PinView />} />
              <Route path="/saved" element={<Saved />} />
              <Route path="/settings" element={<Settings />}>
                <Route index element={<ProfileSettings />} />
                <Route path="display" element={<DisplaySettings />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SlideshowProvider>
    </BrowserRouter>
  )
}
