import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Spinner } from 'glisse'
import { useAuth } from './auth/AuthContext'
import { Wallpaper } from './components/Wallpaper'
import { AppShell } from './components/AppShell'
import { SlideshowProvider } from './slideshow/SlideshowContext'
import { AlbumView } from './routes/AlbumView'
import { Albums } from './routes/Albums'
import { Home } from './routes/Home'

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
        <Spinner size="lg" aria-label="Đang tải" />
      </div>
    )
  }
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <SlideshowProvider>
      <Wallpaper />
      <Routes>
        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<Home />} />
            <Route path="/albums" element={<Albums />} />
            <Route path="/albums/:id" element={<AlbumView />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </SlideshowProvider>
    </BrowserRouter>
  )
}
