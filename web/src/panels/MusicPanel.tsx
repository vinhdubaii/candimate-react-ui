// PAUSED: not rendered anywhere right now. See the note above MusicProvider in ../music/MusicContext.tsx.
import { Button } from 'glisse'
import { PauseIcon, PlayIcon, RepeatIcon, RepeatOneIcon } from '../components/icons'
import { ResponsivePanel } from '../components/ResponsivePanel'
import { TRACKS, useMusic } from '../music/MusicContext'
import { usePanels } from './PanelsContext'

export function MusicPanel() {
  const { panel, close } = usePanels()
  const music = useMusic()
  return (
    <ResponsivePanel
      open={panel === 'music'}
      onOpenChange={(o) => !o && close()}
      title="🎵 Chọn nhạc nền"
      action={
        <Button
          icon={music.playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
          aria-label={music.playing ? 'Dừng' : 'Phát'}
          onClick={music.toggle}
        />
      }
    >
      <ul className="track-list">
        {TRACKS.map((t, i) => (
          <li key={t.src}>
            <button
              type="button"
              className="track"
              aria-pressed={i === music.trackIdx}
              data-paused={!music.playing || undefined}
              onClick={() => music.select(i)}
            >
              <span className="track-emoji" aria-hidden="true">
                {t.emoji}
              </span>
              <span className="track-info">
                <strong>{t.name}</strong>
                <span>{t.artist}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="repeat-row">
        <Button
          icon={<RepeatIcon size={16} />}
          variant={music.repeat === 'all' ? 'filled' : 'glass'}
          aria-pressed={music.repeat === 'all'}
          onClick={() => music.toggleRepeat('all')}
        >
          Lặp tất cả
        </Button>
        <Button
          icon={<RepeatOneIcon size={16} />}
          variant={music.repeat === 'one' ? 'filled' : 'glass'}
          aria-pressed={music.repeat === 'one'}
          onClick={() => music.toggleRepeat('one')}
        >
          Lặp 1 bài
        </Button>
      </div>
    </ResponsivePanel>
  )
}
