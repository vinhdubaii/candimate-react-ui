import { useEffect, useState } from 'react'
import type { Social } from '../../social/useSocial'
import { ArrowLeftIcon, ShareIcon } from '../icons'
import { CommentInput, CommentList, countLabel } from './Comments'

/** The part of the window not covered by the on-screen keyboard. */
function useVisibleArea() {
  const [area, setArea] = useState<{ top: number; height: number }>()
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => setArea({ top: viewport.offsetTop, height: viewport.height })
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])
  return area
}

interface Props {
  social: Social
  draft: string
  onDraft: (value: string | ((old: string) => string)) => void
  onBack: () => void
  onShare: () => void
}

/** Phones: the comments of a pin on a screen of their own. */
export function CommentsScreen({ social, draft, onDraft, onBack, onShare }: Props) {
  const area = useVisibleArea()

  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  }, [])

  return (
    <section className="comments-screen" aria-label="Nhận xét" style={area}>
      <header className="comments-screen-top">
        <button type="button" className="icon-btn" aria-label="Quay lại" onClick={onBack}>
          <ArrowLeftIcon size={24} />
        </button>
        <h2>{countLabel(social.count)}</h2>
        <button type="button" className="icon-btn" aria-label="Chia sẻ" onClick={onShare}>
          <ShareIcon size={22} />
        </button>
      </header>
      <div className="comments-screen-list">
        <CommentList social={social} />
      </div>
      <CommentInput social={social} draft={draft} onDraft={onDraft} />
    </section>
  )
}
