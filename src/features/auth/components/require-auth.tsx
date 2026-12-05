import { Navigate, Outlet, useLocation } from "react-router"
import { useMe } from "../hooks"

export function RequireAuth() {
  const { data: me, isPending } = useMe()
  const location = useLocation()

  if (isPending) {
    return (
      <p role="status" className="px-4 py-12 text-center text-muted-foreground">
        Verificando tu sesión…
      </p>
    )
  }
  if (!me) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/ingresar?next=${next}`} replace />
  }
  return <Outlet />
}
