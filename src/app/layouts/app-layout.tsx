import { NavLink, Outlet } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { SessionLinks } from "@/features/auth/components/session-links"
import { InstitutionalHeader } from "@/app/layouts/institutional-header"

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header>
        <InstitutionalHeader />
        <div className="bg-primary">
          <nav aria-label="Mi cuenta" className="mx-auto flex max-w-6xl flex-wrap gap-1 px-2 py-1 md:px-6">
            <NavLink to="/app" end className={navLinkClass}>Mis solicitudes</NavLink>
            <NavLink to="/app/nueva" className={navLinkClass}>Nueva solicitud</NavLink>
            <SessionLinks myRequests={false} />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
