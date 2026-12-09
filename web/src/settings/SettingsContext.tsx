import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useMediaQuery } from '../lib/useMediaQuery'
import { KEYS, readString, writeString } from '../lib/storage'

export type ThemeChoice = 'light' | 'dark' | 'auto'

export interface Settings {
  /** 'auto' follows the device */
  theme: ThemeChoice
  /** turns off the glass effect (search field, tab bar) and animations */
  perfSaver: boolean
}

interface SettingsValue extends Settings {
  /** the theme actually in use: 'auto' resolved against the device */
  dark: boolean
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void
}

const SettingsContext = createContext<SettingsValue | null>(null)

function loadTheme(): ThemeChoice {
  const v = readString(KEYS.theme)
  return v === 'light' || v === 'dark' ? v : 'auto'
}

function load(): Settings {
  return {
    theme: loadTheme(),
    perfSaver: readString(KEYS.perfSaver) === 'on',
  }
}

function persist<K extends keyof Settings>(key: K, value: Settings[K]) {
  if (key === 'theme') return writeString(KEYS.theme, value as ThemeChoice)
  if (key === 'perfSaver') return writeString(KEYS.perfSaver, value ? 'on' : 'off')
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)
  const deviceDark = useMediaQuery('(prefers-color-scheme: dark)')
  const dark = settings.theme === 'auto' ? deviceDark : settings.theme === 'dark'

  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    persist(key, value)
  }, [])

  // glisse reads data-theme and data-glisse-refraction from <html>.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.dataset.glisseRefraction = settings.perfSaver ? 'off' : 'on'
    root.classList.toggle('perf-saver', settings.perfSaver)
  }, [dark, settings.perfSaver])

  const value = useMemo<SettingsValue>(() => ({ ...settings, dark, set }), [settings, dark, set])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>')
  return ctx
}
