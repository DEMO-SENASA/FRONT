import { Navigate, Outlet, useLocation } from "react-router"
import { useSession } from "@/shared/api/session"
import { useMe } from "../hooks"

export function RequireAuth() {
  const { data: me, isPending } = useMe()
  const location = useLocation()
  const { expired } = useSession()

  if (isPending) {
    return (
      <p role="status" className="px-4 py-12 text-center text-muted-foreground">
        Verificando tu sesión…
      </p>
    )
  }
  if (!me) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/ingresar?${expired === "user" ? "motivo=expirada&" : ""}next=${next}`} replace />
  }
  return <Outlet />
}
