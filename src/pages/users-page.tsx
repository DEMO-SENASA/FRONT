import { UsersManager } from "@/features/admin-users/components/users-manager"
import { PageHeader } from "@/pages/page-header"

export function UsersPage() {
  return (
    <>
      <PageHeader title="Usuarios" description="Administra roles y estado de las cuentas." />
      <UsersManager />
    </>
  )
}
