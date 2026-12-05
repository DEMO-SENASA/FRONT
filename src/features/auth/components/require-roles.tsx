import { Link, Outlet } from "react-router"
import type { Role } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { hasRole, useMe } from "../hooks"

/** Debe ir dentro de `RequireAuth`. Sin alguno de los roles, muestra un aviso de permiso. */
export function RequireRoles({ roles }: { roles: Role[] }) {
  const { data: me } = useMe()
  if (hasRole(me, ...roles)) return <Outlet />
  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-12">
      <h1 className="text-2xl font-semibold">No tienes permiso para ver esta sección.</h1>
      <Button asChild>
        <Link to="/">Volver al inicio</Link>
      </Button>
    </main>
  )
}
