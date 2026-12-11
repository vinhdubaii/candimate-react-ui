import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Gallery } from '../components/Gallery'
import { ArrowLeftIcon, ExpandIcon } from '../components/icons'
import { CommentInput, CommentList, CommentRow, countLabel, LoadError } from '../components/pin/Comments'
import { CommentsScreen } from '../components/pin/CommentsScreen'
import { PinActions } from '../components/pin/PinActions'
import { Spinner } from '../components/Spinner'
import { useData, type PhotoItem } from '../data/DataContext'
import { knownRatio, measureRatio, type Ratio } from '../lib/aspect'
import { getList, photoId, pinPath, saveList, type PinState } from '../lib/pin'
import { sharePin } from '../lib/share'
import { thumbUrl } from '../lib/thumb'
import { useIsMobile } from '../lib/useMediaQuery'
import { useToast } from '../lib/useToast'
import { useSocial } from '../social/useSocial'
import { useViewer } from '../viewer/ViewerContext'

/** Back to the list the pin was opened from, or home when the pin's link was visited directly. */
function useBack() {
  const navigate = useNavigate()
  return () => {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (index > 0) navigate(-1)
    else navigate('/', { replace: true })
  }
}

export function PinView() {
  const { id } = useParams()
  const { status, items } = useData()
  const state = useLocation().state as PinState | null

  const item = useMemo(() => {
    const matches = items.filter((it) => photoId(it.photo) === id)
    return matches.find((it) => it.album.id === state?.album) ?? matches[0]
  }, [items, id, state?.album])

  if (status === 'loading') {
    return (
      <div className="page-status">
        <Spinner label="Đang tải ảnh" />
      </div>
    )
  }
  if (!item) {
    return (
      <div className="page">
        <p className="empty">
          {status === 'error' ? 'Không tải được ảnh. Thử tải lại trang nhé.' : 'Không tìm thấy ảnh này.'}
        </p>
        <Link to="/" className="link">
          ← Về trang chủ
        </Link>
      </div>
    )
  }
  // keyed: everything on the page belongs to this one photo
  return <Pin key={`${item.album.id}:${item.photo.url}`} item={item} />
}

function Pin({ item }: { item: PhotoItem }) {
  const { photo, album } = item
  const { shuffled } = useData()
  const { open, close } = useViewer()
  const mobile = useIsMobile()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as PinState
  const back = useBack()
  const social = useSocial(photoId(photo))
  const [draft, setDraft] = useState('')
  const [toast, showToast] = useToast()
  const input = useRef<HTMLInputElement>(null)

  // The layout depends on the orientation; sizes are normally in the data, otherwise measure once.
  const [measured, setMeasured] = useState<Ratio>()
  const ratio = knownRatio(photo) ?? measured
  const unknown = !ratio
  useEffect(() => {
    if (!unknown) return
    let alive = true
    void measureRatio(photo.url, thumbUrl(photo.url, 400)).then((r) => alive && setMeasured(r))
    return () => {
      alive = false
    }
  }, [unknown, photo.url])
  const landscape = Boolean(ratio && ratio.w > ratio.h)

  // Same album first, then the others; `shuffled` is fixed for the visit, so the order is stable.
  const related = useMemo(() => {
    const others = shuffled.filter((it) => it.photo.url !== photo.url)
    return [...others.filter((it) => it.album.id === album.id), ...others.filter((it) => it.album.id !== album.id)]
  }, [shuffled, photo.url, album.id])

  function expand() {
    let list = getList(state.list)
    let index = list?.findIndex((it) => it.photo.url === photo.url && it.album.id === album.id) ?? -1
    if (!list || index < 0) {
      list = [item, ...related]
      index = 0
    }
    const listId = saveList(list)
    open(list, index, (last, toComments) => {
      left.current = { last, toComments, listId }
      // phones: leave the viewer's history entry first; the effect below does the rest
      if ((window.history.state as { usr?: PinState } | null)?.usr?.viewer) navigate(-1)
      else if (!mobile) settle()
    })
    // phones: an entry of its own, so the system Back closes the viewer
    if (mobile) navigate(location.pathname, { replace: viewerEntry, state: { ...state, viewer: true } })
  }

  const left = useRef<{ last: PhotoItem; toComments: boolean; listId: string } | null>(null)
  function settle() {
    const done = left.current
    if (!done) return
    left.current = null
    const { last, toComments, listId } = done
    const next: PinState = { album: last.album.id, list: listId }
    // swiped to another photo: show that one here, without adding a step to Back
    if (last.photo.url !== photo.url) navigate(pinPath(last.photo), { replace: true, state: next })
    if (toComments) navigate(pinPath(last.photo), { state: { ...next, comments: true } })
  }

  const viewerEntry = Boolean(state.viewer)
  const wasInViewer = useRef(false)
  useEffect(() => {
    if (viewerEntry) {
      wasInViewer.current = true
      return
    }
    if (!wasInViewer.current) return
    wasInViewer.current = false
    close() // system Back: the viewer is still open
    settle()
  })

  const share = () => void sharePin(pinPath(photo), photo.name, mobile).then(showToast)
  const like = () => void social.toggleLike().then(showToast)
  const openComments = () => navigate(location.pathname, { state: { ...state, comments: true } })
  const commentsOpen = mobile && Boolean(state.comments)
  const first = social.comments[0]

  if (!ratio) {
    return (
      <div className="page-status">
        <Spinner label="Đang tải ảnh" />
      </div>
    )
  }

  const card = (columns: number) => {
    const stacked = mobile || columns < 4
    return (
      <article className="pin-card" data-stacked={stacked || undefined} data-landscape={landscape || undefined}>
        <div className="pin-photo" style={{ aspectRatio: `${ratio.w} / ${ratio.h}` }}>
          <img src={photo.url} alt={photo.name} />
          <button type="button" className="pin-float pin-back" aria-label="Quay lại" onClick={back}>
            <ArrowLeftIcon size={22} />
          </button>
          <button type="button" className="pin-float pin-expand" aria-label="Phóng to ảnh" onClick={expand}>
            <ExpandIcon size={20} />
          </button>
        </div>
        <div className="pin-panel">
          <div className="pin-panel-in">
            <PinActions
              item={item}
              social={social}
              showCommentCount={mobile}
              onLike={like}
              onComment={mobile ? openComments : () => input.current?.focus()}
              onShare={share}
            />
            <div className="pin-meta">
              <p className="pin-album">
                <Link to={`/albums/${album.id}`}>
                  {album.emoji} {album.title}
                </Link>
                <span className="muted">{album.date}</span>
              </p>
              <h1>{photo.name}</h1>
            </div>
            {mobile ? (
              <div className="pin-preview">
                {social.loadError ? (
                  <LoadError onRetry={social.retry} />
                ) : social.loading ? (
                  <p className="comments-empty">Đang tải nhận xét…</p>
                ) : first ? (
                  <>
                    <CommentRow comment={first} />
                    <button type="button" className="pin-all" onClick={openComments}>
                      Xem tất cả bình luận
                    </button>
                  </>
                ) : (
                  <button type="button" className="pin-invite" onClick={openComments}>
                    Hãy viết nhận xét đầu tiên
                  </button>
                )}
              </div>
            ) : (
              <>
                <h2 className="pin-count">{countLabel(social.count)}</h2>
                <div className="pin-comments">
                  <CommentList social={social} />
                </div>
                <CommentInput social={social} draft={draft} onDraft={setDraft} inputRef={input} />
              </>
            )}
          </div>
        </div>
      </article>
    )
  }

  return (
    <>
      <div className="page pin-page" inert={commentsOpen}>
        <Gallery key={location.pathname} items={related} lead={card} leadSpan={landscape ? 4 : 3} />
      </div>
      {commentsOpen && (
        <CommentsScreen social={social} draft={draft} onDraft={setDraft} onBack={() => navigate(-1)} onShare={share} />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
