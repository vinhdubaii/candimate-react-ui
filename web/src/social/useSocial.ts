import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import {
  deleteComment,
  fetchComments,
  fetchStats,
  insertComment,
  isAdmin,
  setLike,
  type Comment,
  type Stats,
} from './api'

interface Loaded {
  rows: Comment[]
  more: boolean
}

// What was last seen for each photo, so coming back to a pin shows it at once (and the page keeps
// its height, which the scroll position depends on). It is fetched again every time.
const seen = new Map<string, { stats?: Stats; list?: Loaded }>()

const remember = (id: string, part: { stats?: Stats; list?: Loaded }) => seen.set(id, { ...seen.get(id), ...part })

/** Likes and comments of one photo. Mount it keyed by photo: the state is not reset when the id changes. */
export function useSocial(photoId: string) {
  const { session } = useAuth()
  const userId = session?.user.id

  // undefined: still loading; null: failed
  const [stats, setStats] = useState<Stats | null | undefined>(() => seen.get(photoId)?.stats)
  const [list, setList] = useState<Loaded | undefined>(() => seen.get(photoId)?.list)
  const [added, setAdded] = useState<Comment[]>([]) // written here while later pages are not loaded yet
  const [loadError, setLoadError] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [admin, setAdmin] = useState(false)
  const liking = useRef(false)
  const sendingRef = useRef(false)
  const [attempt, setAttempt] = useState(0)
  const edits = useRef(0) // likes and comments changed here: an answer asked for before that is out of date

  useEffect(() => {
    let alive = true
    const at = edits.current
    const stale = () => at !== edits.current && (setAttempt((a) => a + 1), true) // ask again
    fetchStats(photoId).then(
      (s) => alive && !stale() && setStats(s),
      () => alive && setStats((old) => old ?? null),
    )
    fetchComments(photoId, 0).then(
      (page) => {
        if (!alive || stale()) return
        setList(page)
        setLoadError(false)
      },
      () => alive && setLoadError(true),
    )
    return () => {
      alive = false
    }
  }, [photoId, attempt])

  useEffect(() => {
    if (stats) remember(photoId, { stats })
  }, [photoId, stats])
  useEffect(() => {
    if (list) remember(photoId, { list })
  }, [photoId, list])

  useEffect(() => {
    if (!userId) return
    let alive = true
    void isAdmin(userId).then((a) => alive && setAdmin(a))
    return () => {
      alive = false
    }
  }, [userId])

  const comments = useMemo(() => {
    const rows = list?.rows ?? []
    const ids = new Set(rows.map((c) => c.id))
    return [...rows, ...added.filter((c) => !ids.has(c.id))]
  }, [list, added])

  const bumpComments = useCallback((by: number) => {
    setStats((s) => (s ? { ...s, comments: Math.max(0, s.comments + by) } : s))
  }, [])

  const retry = useCallback(() => {
    setLoadError(false)
    setAttempt((a) => a + 1)
  }, [])

  const loadMore = useCallback(async () => {
    if (!list || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await fetchComments(photoId, list.rows.length)
      setList((old) => {
        const have = new Set(old?.rows.map((c) => c.id))
        return { rows: [...(old?.rows ?? []), ...page.rows.filter((c) => !have.has(c.id))], more: page.more }
      })
      setError(null)
    } catch {
      setError('Không tải thêm được nhận xét. Thử lại nhé.')
    }
    setLoadingMore(false)
  }, [photoId, list, loadingMore])

  /** True when the comment was posted; otherwise the typed text should stay. */
  const add = useCallback(
    async (body: string) => {
      if (sendingRef.current) return false
      sendingRef.current = true
      setSending(true)
      setError(null)
      let ok = false
      try {
        const comment = await insertComment(photoId, body)
        edits.current++
        if (list && !list.more) setList((old) => old && { ...old, rows: [...old.rows, comment] })
        else setAdded((a) => [...a, comment])
        bumpComments(1)
        ok = true
      } catch (e) {
        const { code, message } = e as { code?: string; message?: string }
        // P0001 is the database's own message (too many comments), written in Vietnamese
        setError(code === 'P0001' && message ? message : 'Không gửi được nhận xét. Thử lại nhé.')
      }
      sendingRef.current = false
      setSending(false)
      return ok
    },
    [photoId, list, bumpComments],
  )

  const remove = useCallback(
    async (id: number) => {
      setError(null)
      try {
        await deleteComment(id)
        edits.current++
        setList((old) => old && { ...old, rows: old.rows.filter((c) => c.id !== id) })
        setAdded((a) => a.filter((c) => c.id !== id))
        bumpComments(-1)
      } catch {
        setError('Không xoá được nhận xét. Thử lại nhé.')
      }
    },
    [bumpComments],
  )

  const liked = stats?.liked ?? false
  /** Optimistic; taps while a request is in flight are ignored. Returns an error message, if any. */
  const toggleLike = useCallback(async () => {
    if (liking.current || stats === undefined) return null
    liking.current = true
    const fail = (message: string) => {
      setError(message)
      liking.current = false
      return message
    }
    // the numbers could not be loaded earlier: try again before changing them
    const before = stats ?? (await fetchStats(photoId).catch(() => null))
    if (!before) return fail('Không thả tim được. Thử lại nhé.')
    const next = !before.liked
    const likes = Math.max(0, before.likes + (next ? 1 : -1))
    edits.current++
    setError(null)
    setStats((s) => ({ ...(s ?? before), liked: next, likes }))
    try {
      await setLike(photoId, next)
    } catch (e) {
      // 23505: already liked (from another tab or device), so ask for the real numbers
      const real = (e as { code?: string }).code === '23505' && (await fetchStats(photoId).catch(() => null))
      if (!real) {
        setStats((s) => s && { ...s, liked: before.liked, likes: before.likes })
        return fail(next ? 'Không thả tim được. Thử lại nhé.' : 'Không bỏ tim được. Thử lại nhé.')
      }
      setStats(real)
    }
    liking.current = false
    return null
  }, [photoId, stats])

  return {
    likes: stats ? stats.likes : null,
    liked,
    likeReady: stats !== undefined,
    toggleLike,
    /** null when unknown */
    count: stats ? stats.comments : list && !list.more ? comments.length : null,
    comments,
    loading: !list && !loadError,
    loadError: loadError && !list,
    more: list?.more ?? false,
    loadingMore,
    loadMore,
    retry,
    add,
    sending,
    remove,
    canDelete: (c: Comment) => admin || c.user_id === userId,
    error,
  }
}

export type Social = ReturnType<typeof useSocial>
