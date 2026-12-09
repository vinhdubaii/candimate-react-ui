import { createClient, type Session } from '@supabase/supabase-js'

// The publishable (anon) key is public by design; same project as the old site.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://ozhdztltphgrgqygklpq.supabase.co'
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'sb_publishable_tpeYSmMt9C91XtNN75PmRQ_tKIXlnvB'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
})

const COOKIE = 'sb-access-token'

function setCookie(value: string, maxAgeSeconds: number) {
  document.cookie = `${COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax; Secure`
}

function deleteCookie() {
  document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`
}

// The Cloudflare Pages middleware verifies this cookie at the edge, so it has to
// follow the session (sign-in, token refresh, sign-out).
export function syncSessionToCookie(session: Session | null) {
  if (session?.access_token) {
    setCookie(session.access_token, session.expires_in ? Number(session.expires_in) : 3600)
  } else {
    deleteCookie()
  }
}
