import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, syncSessionToCookie } from '../lib/supabase'

export interface UserInfo {
  name: string
  email: string
  avatarUrl: string | null
}

interface AuthValue {
  /** true until the first session lookup finishes */
  loading: boolean
  session: Session | null
  user: UserInfo | null
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

function toUserInfo(session: Session | null): UserInfo | null {
  const u = session?.user
  if (!u) return null
  const meta = (u.user_metadata ?? {}) as Record<string, string | undefined>
  return {
    avatarUrl: meta.avatar_url ?? meta.picture ?? null,
    name: meta.full_name ?? meta.name ?? (u.email ? u.email.split('@')[0] : 'Người dùng'),
    email: u.email ?? '',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      syncSessionToCookie(data.session)
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_OUT') {
        syncSessionToCookie(next)
      }
      setSession(next)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    syncSessionToCookie(null)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ loading, session, user: toUserInfo(session), signOut }),
    [loading, session, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
