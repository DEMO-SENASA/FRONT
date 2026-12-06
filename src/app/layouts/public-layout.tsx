import { Outlet } from "react-router"
import { NavBar } from "@/app/layouts/nav-bar"
import { useNavItems } from "@/app/layouts/use-nav-items"
import { InstitutionalHeader } from "@/app/layouts/institutional-header"
import { AccountMenu } from "@/features/auth/components/account-menu"
import { HealthStatus } from "@/shared/components/health-status"

const baseItems = [
  { to: "/", label: "Inicio", end: true },
  { to: "/solicitar", label: "Solicitar espacio" },
  { to: "/consultar", label: "Consultar solicitud" },
]

export function PublicLayout() {
  const items = useNavItems(baseItems)
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Saltar al contenido
      </a>
      <header>
        <InstitutionalHeader />
        <NavBar label="Principal" items={items} account={<AccountMenu allowGuest />} />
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
