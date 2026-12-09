import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './auth/AuthContext'
import { DataProvider } from './data/DataContext'
import { FavoritesProvider } from './favorites/FavoritesContext'
import { ViewerProvider } from './viewer/ViewerContext'
import { SettingsProvider } from './settings/SettingsContext'
import App from './App'
import './index.css'

// Registers the worker that clears the old version's caches (see public/sw.js).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

// The music player is paused: MusicProvider / PanelsProvider are intentionally not mounted (see music/MusicContext.tsx).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <AuthProvider>
        <DataProvider>
          <FavoritesProvider>
            <ViewerProvider>
              <App />
            </ViewerProvider>
          </FavoritesProvider>
        </DataProvider>
      </AuthProvider>
    </SettingsProvider>
  </StrictMode>,
)
