import { NavLink, Outlet } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { SessionLinks } from "@/features/auth/components/session-links"
import { InstitutionalHeader } from "@/app/layouts/institutional-header"

const items = [
  { to: "/gestion", label: "Bandeja", end: true },
  { to: "/gestion/calendario", label: "Calendario" },
  { to: "/gestion/espacios", label: "Espacios" },
  { to: "/gestion/usuarios", label: "Usuarios" },
  { to: "/gestion/parametros", label: "Parámetros" },
]

export function AdminLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header>
        <InstitutionalHeader />
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="bg-primary md:w-60 md:shrink-0">
          <nav aria-label="Gestión" className="flex flex-wrap gap-1 px-2 py-1 md:flex-col md:flex-nowrap md:py-4">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={navLinkClass}>
                {i.label}
              </NavLink>
            ))}
            <SessionLinks admin={false} />
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
