import { NavLink, Outlet } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { Brand } from "@/app/layouts/brand"
import { HealthStatus } from "@/shared/components/health-status"

export function PublicLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Saltar al contenido
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Brand />
          <nav aria-label="Principal" className="flex flex-wrap gap-1">
            <NavLink to="/" end className={navLinkClass}>Inicio</NavLink>
            <NavLink to="/consultar" className={navLinkClass}>Consultar solicitud</NavLink>
            <NavLink to="/ingresar" className={navLinkClass}>Ingresar</NavLink>
          </nav>
        </div>
      </header>
      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">
        <Outlet />
      </main>
      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-muted-foreground">
          <span>© SENASA · Servicio Nacional de Sanidad Agraria</span>
          <HealthStatus />
        </div>
      </footer>
    </div>
  )
}
