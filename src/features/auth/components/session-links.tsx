import { NavLink } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { hasRole, useLogout, useMe } from "../hooks"

/** Enlaces de sesión para las barras de navegación: ingresar, o nombre y cerrar sesión. */
export function SessionLinks({ myRequests = true, admin = true }: { myRequests?: boolean; admin?: boolean }) {
  const { data: me, isPending } = useMe()
  const logout = useLogout()

  if (isPending) return null
  if (!me) return <NavLink to="/ingresar" className={navLinkClass}>Ingresar</NavLink>

  return (
    <>
      {myRequests && <NavLink to="/app" className={navLinkClass}>Mis solicitudes</NavLink>}
      {admin && hasRole(me, "REVISOR", "APROBADOR", "ADMIN") && (
        <NavLink to="/gestion" className={navLinkClass}>Gestión</NavLink>
      )}
      <span className="inline-flex min-h-11 max-w-48 items-center truncate px-3 text-sm text-primary-foreground/80">
        {me.full_name}
      </span>
      <button
        type="button"
        className={navLinkClass({ isActive: false })}
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Cerrar sesión
      </button>
    </>
  )
}
