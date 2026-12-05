import { NavLink, Outlet } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { Brand } from "@/app/layouts/brand"

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Brand to="/app" />
          <nav aria-label="Mi cuenta" className="flex flex-wrap gap-1">
            <NavLink to="/app" end className={navLinkClass}>Mis solicitudes</NavLink>
            <NavLink to="/app/nueva" className={navLinkClass}>Nueva solicitud</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
