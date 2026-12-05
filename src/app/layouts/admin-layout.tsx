import { NavLink, Outlet } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { Brand } from "@/app/layouts/brand"

const items = [
  { to: "/gestion", label: "Bandeja", end: true },
  { to: "/gestion/calendario", label: "Calendario" },
  { to: "/gestion/espacios", label: "Espacios" },
  { to: "/gestion/usuarios", label: "Usuarios" },
  { to: "/gestion/parametros", label: "Parámetros" },
]

export function AdminLayout() {
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="border-b bg-card md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <div className="px-4 py-3 md:py-5">
          <Brand to="/gestion" />
        </div>
        <nav aria-label="Gestión" className="flex flex-wrap gap-1 px-2 pb-3 md:flex-col md:flex-nowrap">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={navLinkClass}>
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
        <Outlet />
      </main>
    </div>
  )
}
