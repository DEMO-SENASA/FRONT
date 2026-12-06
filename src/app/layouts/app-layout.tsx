import { Outlet } from "react-router"
import { NavBar } from "@/app/layouts/nav-bar"
import { useNavItems } from "@/app/layouts/use-nav-items"
import { AccountMenu } from "@/features/auth/components/account-menu"
import { InstitutionalHeader } from "@/app/layouts/institutional-header"

const baseItems = [
  { to: "/app", label: "Mis solicitudes", end: true },
  { to: "/app/nueva", label: "Nueva solicitud" },
]

export function AppLayout() {
  const items = useNavItems(baseItems)
  return (
    <div className="flex min-h-svh flex-col">
      <header>
        <InstitutionalHeader />
        <NavBar label="Mi cuenta" items={items} account={<AccountMenu />} />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
