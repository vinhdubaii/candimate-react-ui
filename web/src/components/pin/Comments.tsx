import { type FormEvent, type RefObject } from 'react'
import type { Comment } from '../../social/api'
import type { Social } from '../../social/useSocial'
import { Spinner } from '../Spinner'

const relative = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]

function ago(iso: string) {
  const seconds = (Date.parse(iso) - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.trunc(seconds / size), unit)
  }
  return 'vừa xong'
}

/** One comment. The text is rendered as plain text by React. */
export function CommentRow({ comment, onDelete }: { comment: Comment; onDelete?: () => void }) {
  const name = comment.user_name || 'Ẩn danh'
  return (
    <div className="comment">
      <span className="avatar avatar-fallback comment-avatar" aria-hidden="true">
        {Array.from(name)[0].toUpperCase()}
      </span>
      <div className="comment-main">
        <p className="comment-body">
          <strong>{name}</strong> {comment.body}
        </p>
        <div className="comment-meta">
          <time dateTime={comment.created_at}>{ago(comment.created_at)}</time>
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Xoá nhận xét này?')) onDelete()
              }}
            >
              Xoá
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export const countLabel = (count: number | null) => (count === null ? 'Nhận xét' : `${count} nhận xét`)

export function CommentList({ social }: { social: Social }) {
  const { comments, loading, loadError, more, loadingMore } = social
  return (
    <>
      {loading && (
        <div className="comments-status">
          <Spinner label="Đang tải nhận xét" />
        </div>
      )}
      {loadError && <LoadError onRetry={social.retry} />}
      {!loading && !loadError && comments.length === 0 && (
        <p className="comments-empty">Chưa có nhận xét nào. Hãy là người đầu tiên!</p>
      )}
      {comments.map((c) => (
        <CommentRow key={c.id} comment={c} onDelete={social.canDelete(c) ? () => void social.remove(c.id) : undefined} />
      ))}
      {more && (
        <button type="button" className="comments-more" disabled={loadingMore} onClick={() => void social.loadMore()}>
          {loadingMore ? 'Đang tải…' : 'Xem thêm nhận xét'}
        </button>
      )}
    </>
  )
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <p className="comments-error" role="alert">
      Không tải được nhận xét.{' '}
      <button type="button" onClick={onRetry}>
        Thử lại
      </button>
    </p>
  )
}

interface InputProps {
  social: Social
  draft: string
  onDraft: (value: string | ((old: string) => string)) => void
  inputRef?: RefObject<HTMLInputElement | null>
}

export function CommentInput({ social, draft, onDraft, inputRef }: InputProps) {
  async function submit(e: FormEvent) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || social.sending) return
    // keep anything typed while it was being sent
    if (await social.add(body)) onDraft((now) => (now.trim() === body ? '' : now))
  }
  return (
    <div className="comment-form-wrap">
      {social.error && (
        <p className="comments-error" role="alert">
          {social.error}
        </p>
      )}
      <form className="comment-form" onSubmit={submit}>
        <input
          ref={inputRef}
          type="text"
          aria-label="Thêm nhận xét"
          placeholder="Thêm nhận xét"
          maxLength={500}
          enterKeyHint="send"
          autoComplete="off"
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
        />
        {draft.trim() && (
          <button type="submit" disabled={social.sending}>
            {social.sending ? 'Đang gửi' : 'Gửi'}
          </button>
        )}
      </form>
    </div>
  )
}
