import { useEffect, useState } from 'react'
import { fetchWallpapers } from '../data/api'
import { useSettings } from '../settings/SettingsContext'

/** Full-screen picture behind the app. Glass needs something to bend, so this is what makes it read as glass. */
export function Wallpaper() {
  const { perfSaver, wallpaperChoice } = useSettings()
  const [files, setFiles] = useState<string[]>([])
  // One random pick per visit, so "random" doesn't change on every re-render.
  const [randomSeed] = useState(() => Math.random())

  useEffect(() => {
    if (perfSaver) return
    let alive = true
    fetchWallpapers()
      .then((list) => alive && setFiles(list))
      .catch(() => alive && setFiles([]))
    return () => {
      alive = false
    }
  }, [perfSaver])

  if (perfSaver || files.length === 0) return null

  const file =
    wallpaperChoice && files.includes(wallpaperChoice)
      ? wallpaperChoice
      : files[Math.floor(randomSeed * files.length)]

  return <img className="wallpaper" data-glisse-backdrop="" src={`/themes/${file}`} alt="" />
}
