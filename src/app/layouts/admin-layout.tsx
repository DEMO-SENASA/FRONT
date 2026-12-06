import { Ban, History, Building2, CalendarDays, DoorOpen, Inbox, SlidersHorizontal, Users, type LucideIcon } from "lucide-react"
import { Link, NavLink, Outlet } from "react-router"
import { NavBar } from "@/app/layouts/nav-bar"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { hasRole, useMe } from "@/features/auth/hooks"
import { useCounters } from "@/features/staff/hooks"
import type { Role } from "@/shared/api/types"
import { AccountMenu } from "@/features/auth/components/account-menu"
import { InstitutionalHeader } from "@/app/layouts/institutional-header"
import { cn } from "@/shared/lib/utils"

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean; roles?: Role[] }
type Group = { title: string; items: Item[] }

// Sin `roles`, el enlace lo ven todos los de gestión.
const GROUPS: Group[] = [
  {
    title: "Operación",
    items: [
      { to: "/gestion", label: "Bandeja", icon: Inbox, end: true },
      { to: "/gestion/calendario", label: "Calendario", icon: CalendarDays },
      { to: "/gestion/bloqueos", label: "Bloqueos", icon: Ban, roles: ["REVISOR", "ADMIN"] },
    ],
  },
  {
    title: "Configuración",
    items: [
      { to: "/gestion/espacios", label: "Espacios", icon: DoorOpen, roles: ["ADMIN"] },
      { to: "/gestion/unidades", label: "Unidades", icon: Building2, roles: ["ADMIN"] },
      { to: "/gestion/usuarios", label: "Usuarios", icon: Users, roles: ["ADMIN"] },
      { to: "/gestion/parametros", label: "Parámetros", icon: SlidersHorizontal, roles: ["ADMIN"] },
      { to: "/gestion/auditoria", label: "Auditoría", icon: History, roles: ["ADMIN"] },
    ],
  },
]

export function AdminLayout() {
  const { data: me } = useMe()
  const { data: counters } = useCounters()
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || hasRole(me, ...i.roles)) })).filter((g) => g.items.length > 0)
  const mine = counters?.mine_to_act ?? 0
  // El panel móvil de NavBar usa enlaces planos; ahí «Mis solicitudes» y el contador van en el texto.
  const flat = [
    ...groups.flatMap((g) => g.items.map((i) => ({ to: i.to, end: i.end, label: i.to === "/gestion" && mine > 0 ? `Bandeja (${mine} te tocan)` : i.label }))),
    { to: "/app", label: "Mis solicitudes", end: true },
  ]
  return (
    <div className="flex min-h-svh flex-col">
      <header>
        <InstitutionalHeader />
        <NavBar
          label="Menú de gestión"
          items={flat}
          linksFromMd={false}
          account={
            <div className="flex items-center gap-1">
              <Link to="/app" className={cn(navLinkClass({ isActive: false }), "hidden md:inline-flex")}>
                Mis solicitudes
              </Link>
              <AccountMenu />
            </div>
          }
        />
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="hidden bg-primary md:block md:w-60 md:shrink-0">
          <nav aria-label="Gestión" className="flex flex-col gap-4 px-2 py-4">
            {groups.map((g) => (
              <div key={g.title} role="group" aria-label={g.title} className="flex flex-col gap-1">
                <p aria-hidden="true" className="px-3 text-xs font-semibold uppercase tracking-wide text-primary-foreground/80">
                  {g.title}
                </p>
                {g.items.map((i) => (
                  <NavLink key={i.to} to={i.to} end={i.end} className={(s) => cn(navLinkClass(s), "w-full gap-2")}>
                    <i.icon aria-hidden="true" className="size-4 shrink-0" />
                    {i.label}
                    {i.to === "/gestion" && mine > 0 && (
                      <span aria-label={`${mine} te tocan`} className="ml-auto rounded-full bg-primary-foreground px-2 text-xs font-semibold text-primary">
                        {mine}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
