import { supabase } from '../lib/supabase'

// Likes and comments (see supabase/tim-va-comment.sql). Row Level Security does the protection.

export const PAGE = 30
const COLUMNS = 'id,user_id,user_name,body,created_at'

export interface Comment {
  id: number
  user_id: string
  user_name: string
  body: string
  created_at: string
}

export interface Stats {
  likes: number
  comments: number
  liked: boolean
}

export async function fetchStats(photoId: string): Promise<Stats> {
  const { data, error } = await supabase.rpc('thong_ke_anh', { ids: [photoId] })
  if (error) throw error
  const row = (data as { so_tim: number; so_comment: number; da_tim: boolean }[])[0]
  if (!row) throw new Error('thong_ke_anh: no row')
  return { likes: Number(row.so_tim), comments: Number(row.so_comment), liked: row.da_tim }
}

/** One page, oldest first, starting at `from`. */
export async function fetchComments(photoId: string, from: number) {
  const { data, error } = await supabase
    .from('comments')
    .select(COLUMNS)
    .eq('photo_id', photoId)
    .order('created_at')
    .order('id')
    .range(from, from + PAGE) // one extra row says whether there is more
  if (error) throw error
  const rows = data as Comment[]
  return { rows: rows.slice(0, PAGE), more: rows.length > PAGE }
}

/** The database sets the user and the name. */
export async function insertComment(photoId: string, body: string): Promise<Comment> {
  const { data, error } = await supabase
    .from('comments')
    .insert({ photo_id: photoId, body })
    .select(COLUMNS)
    .single()
  if (error) throw error
  return data as Comment
}

export async function deleteComment(id: number) {
  const { data, error } = await supabase.from('comments').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('comment not deleted') // refused by Row Level Security
}

export async function setLike(photoId: string, liked: boolean) {
  const { error } = liked
    ? await supabase.from('likes').insert({ photo_id: photoId })
    : await supabase.from('likes').delete().eq('photo_id', photoId) // RLS limits it to your own row
  if (error) throw error
}

const admins = new Map<string, Promise<boolean>>()

export function isAdmin(userId: string): Promise<boolean> {
  let p = admins.get(userId)
  if (!p) {
    p = (async () => {
      const { data, error } = await supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
      if (error) admins.delete(userId) // ask again next time
      return Boolean(data)
    })()
    admins.set(userId, p)
  }
  return p
}
