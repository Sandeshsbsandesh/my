import { useEffect, useState, type ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { getSession, getStoredToken, type AuthUser } from "../../lib/auth-client"
import { refreshWorkspaces } from "../../lib/workspaces"
import { AppLoader } from "./AppLoader"

export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation()
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!getStoredToken()) {
        if (!cancelled) {
          setUser(null)
          setReady(true)
        }
        return
      }
      const session = await getSession()
      if (session) {
        try {
          await refreshWorkspaces()
        } catch {
          /* workspaces refresh can fail separately */
        }
      }
      if (!cancelled) {
        setUser(session)
        setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [location.pathname])

  if (!ready) {
    return (
      <div className="grid min-h-svh place-items-center bg-[var(--app-bg,#f3f0e8)]">
        <AppLoader label="Checking session…" />
      </div>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  return children
}
