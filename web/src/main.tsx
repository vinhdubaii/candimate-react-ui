import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './auth/AuthContext'
import { DataProvider } from './data/DataContext'
import { FavoritesProvider } from './favorites/FavoritesContext'
import { MusicProvider } from './music/MusicContext'
import { PanelsProvider } from './panels/PanelsContext'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <AuthProvider>
        <DataProvider>
          <FavoritesProvider>
            <MusicProvider>
              <PanelsProvider>
                <ViewerProvider>
                  <App />
                </ViewerProvider>
              </PanelsProvider>
            </MusicProvider>
          </FavoritesProvider>
        </DataProvider>
      </AuthProvider>
    </SettingsProvider>
  </StrictMode>,
)
