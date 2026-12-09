import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { KEYS, readString, writeString } from '../lib/storage'

export interface Settings {
  dark: boolean
  autoplay: boolean
  sidebarRight: boolean
  autoHideSidebar: boolean
  perfSaver: boolean
  /** wallpaper file name; '' means a random one each visit */
  wallpaperChoice: string
}

interface SettingsValue extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void
}

const SettingsContext = createContext<SettingsValue | null>(null)

function load(): Settings {
  return {
    dark: readString(KEYS.theme) === 'dark',
    autoplay: readString(KEYS.autoplay) !== 'off',
    sidebarRight: readString(KEYS.sidebarRight) === 'on',
    autoHideSidebar: readString(KEYS.autoHideSidebar) === 'on',
    perfSaver: readString(KEYS.perfSaver) === 'on',
    wallpaperChoice: readString(KEYS.wallpaperChoice) ?? '',
  }
}

const onOff = (v: boolean) => (v ? 'on' : 'off')

function persist<K extends keyof Settings>(key: K, value: Settings[K]) {
  switch (key) {
    case 'dark':
      return writeString(KEYS.theme, value ? 'dark' : 'light')
    case 'autoplay':
      return writeString(KEYS.autoplay, onOff(value as boolean))
    case 'sidebarRight':
      return writeString(KEYS.sidebarRight, onOff(value as boolean))
    case 'autoHideSidebar':
      return writeString(KEYS.autoHideSidebar, onOff(value as boolean))
    case 'perfSaver':
      return writeString(KEYS.perfSaver, onOff(value as boolean))
    case 'wallpaperChoice':
      return writeString(KEYS.wallpaperChoice, (value as string) || null)
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)

  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    persist(key, value)
  }, [])

  // glisse reads data-theme and data-glisse-refraction from <html>.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = settings.dark ? 'dark' : 'light'
    root.dataset.glisseRefraction = settings.perfSaver ? 'off' : 'on'
    root.classList.toggle('perf-saver', settings.perfSaver)
  }, [settings.dark, settings.perfSaver])

  const value = useMemo<SettingsValue>(() => ({ ...settings, set }), [settings, set])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>')
  return ctx
}
