// Same localStorage keys as the old app.js, so existing users keep their settings.
export const KEYS = {
  theme: 'theme', // 'light' | 'dark' | 'auto' (default auto)
  perfSaver: 'perfSaver', // 'on' | 'off'
  // Music is paused for now (see music/MusicContext.tsx); its keys stay so nothing is lost when it comes back.
  autoplay: 'autoplay', // 'on' | 'off' (default on)
  trackIdx: 'trackIdx',
  repeatMode: 'repeatMode', // 'all' | 'one' | 'none'
  favorites: 'favorites', // { [photoUrl]: timestamp }
  arCache: 'arCache', // { [photoUrl]: aspect ratio }
} as const

export function readString(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeString(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage can be unavailable (private mode); settings just won't persist */
  }
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = readString(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): void {
  writeString(key, JSON.stringify(value))
}
