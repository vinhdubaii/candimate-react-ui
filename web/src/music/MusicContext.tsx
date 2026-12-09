import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { KEYS, readString, writeString } from '../lib/storage'

export interface Track {
  src: string
  emoji: string
  name: string
  artist: string
}

export const TRACKS: Track[] = [
  {
    src: 'https://res.cloudinary.com/dlrax6e5x/video/upload/v1777554981/pdheicppbdxl8t2lryyn.mp3',
    emoji: '🌤️',
    name: 'Trời Hửng Nắng',
    artist: 'Uông Tô Lang',
  },
  {
    src: 'https://res.cloudinary.com/dlrax6e5x/video/upload/v1774274445/ypnxtx3d0yio7tgkbuai.mp3',
    emoji: '🌌',
    name: 'Call of Silence - Clear Sky remix',
    artist: "Don't know",
  },
  {
    src: 'https://res.cloudinary.com/dlrax6e5x/video/upload/v1774274730/kmwdpqkvfncgwqeuusps.mp3',
    emoji: '💙',
    name: 'Một đời (Solo violin)',
    artist: '14 Casper',
  },
]

export type RepeatMode = 'all' | 'one' | 'none'

interface MusicValue {
  trackIdx: number
  playing: boolean
  repeat: RepeatMode
  toggle: () => void
  select: (idx: number) => void
  toggleRepeat: (mode: 'all' | 'one') => void
}

const MusicContext = createContext<MusicValue | null>(null)

function initialTrack(): number {
  const n = parseInt(readString(KEYS.trackIdx) ?? '0', 10)
  return Number.isInteger(n) && n >= 0 && n < TRACKS.length ? n : 0
}

function initialRepeat(): RepeatMode {
  const v = readString(KEYS.repeatMode)
  return v === 'one' || v === 'none' ? v : 'all'
}

/**
 * PAUSED. The music player is switched off for now: nothing mounts this provider, so no <audio> is
 * created and nothing listens for the first tap. To bring it back:
 *   1. wrap the app in <MusicProvider> (main.tsx)
 *   2. wrap it in <PanelsProvider> too and render <MusicPanel /> inside the shell
 *   3. add a button that calls usePanels().toggle('music') to the nav
 *   4. add a "Tự phát nhạc" switch that writes KEYS.autoplay
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const autoplay = readString(KEYS.autoplay) !== 'off'
  const [audio] = useState(() => {
    const a = new Audio()
    a.preload = 'none'
    return a
  })
  const [trackIdx, setTrackIdx] = useState(initialTrack)
  const [repeat, setRepeat] = useState<RepeatMode>(initialRepeat)
  const [playing, setPlaying] = useState(false)

  const trackRef = useRef(trackIdx)
  const repeatRef = useRef(repeat)
  useEffect(() => {
    trackRef.current = trackIdx
    repeatRef.current = repeat
  }, [trackIdx, repeat])

  // point the element at a track; start it only when asked to
  const load = useCallback(
    (idx: number, play: boolean) => {
      setTrackIdx(idx)
      writeString(KEYS.trackIdx, String(idx))
      audio.src = TRACKS[idx].src
      if (play) void audio.play().catch(() => {})
    },
    [audio],
  )

  useEffect(() => {
    if (!audio.src) audio.src = TRACKS[trackRef.current].src
    audio.loop = repeat === 'one'
  }, [audio, repeat])

  useEffect(() => {
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      if (repeatRef.current === 'all') load((trackRef.current + 1) % TRACKS.length, true)
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
    }
  }, [audio, load])

  // browsers block sound until the person interacts, so start on the first tap if autoplay is on
  useEffect(() => {
    if (!autoplay) return
    const start = () => {
      void audio.play().catch(() => {})
      document.removeEventListener('click', start)
      document.removeEventListener('touchstart', start)
    }
    document.addEventListener('click', start)
    document.addEventListener('touchstart', start)
    return () => {
      document.removeEventListener('click', start)
      document.removeEventListener('touchstart', start)
    }
  }, [audio, autoplay])

  const toggle = useCallback(() => {
    if (audio.paused) void audio.play().catch(() => {})
    else audio.pause()
  }, [audio])

  const select = useCallback((idx: number) => load(idx, !audio.paused), [audio, load])

  const toggleRepeat = useCallback((mode: 'all' | 'one') => {
    setRepeat((prev) => {
      const next: RepeatMode = prev === mode ? 'none' : mode
      writeString(KEYS.repeatMode, next)
      return next
    })
  }, [])

  const value = useMemo<MusicValue>(
    () => ({ trackIdx, playing, repeat, toggle, select, toggleRepeat }),
    [trackIdx, playing, repeat, toggle, select, toggleRepeat],
  )
  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}

export function useMusic(): MusicValue {
  const ctx = useContext(MusicContext)
  if (!ctx) throw new Error('useMusic must be used inside <MusicProvider>')
  return ctx
}
