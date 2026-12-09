import { useAuth } from '../auth/AuthContext'

/** The signed-in person's Google picture, or their initial when there isn't one. */
export function Avatar({ size = 32 }: { size?: number }) {
  const { user } = useAuth()
  const style = { width: size, height: size, fontSize: Math.round(size * 0.45) }
  if (user?.avatarUrl) {
    return <img className="avatar" src={user.avatarUrl} alt="" referrerPolicy="no-referrer" style={style} />
  }
  return (
    <span className="avatar avatar-fallback" aria-hidden="true" style={style}>
      {user?.name.slice(0, 1).toUpperCase()}
    </span>
  )
}
