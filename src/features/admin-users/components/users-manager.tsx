import { MoreHorizontal } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/features/auth/error-messages"
import type { Role, UserAdminOut, UserStatus } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import { Input } from "@/shared/components/ui/input"
import { Label } from "@/shared/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table"
import { cn } from "@/shared/lib/utils"
import { useDebouncedValue, useSendActivation, useUsers } from "../hooks"
import { ROLE_LABELS } from "../roles"
import { RolesDialog, StatusDialog } from "./user-dialogs"

const STATUS_UI: Record<UserStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Activo", className: "bg-success-soft text-success" },
  PENDING_ACTIVATION: { label: "Pendiente", className: "bg-warning-soft text-warning" },
  DISABLED: { label: "Deshabilitado", className: "bg-muted text-muted-foreground" },
}

const dateFormat = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Lima",
})
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "Nunca")

const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

function RowActions({
  user,
  onRoles,
  onStatus,
}: {
  user: UserAdminOut
  onRoles: () => void
  onStatus: () => void
}) {
  const resend = useSendActivation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={`Acciones para ${user.full_name}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onRoles}>Editar roles</DropdownMenuItem>
        {user.status !== "PENDING_ACTIVATION" && (
          <DropdownMenuItem onSelect={onStatus}>
            {user.status === "DISABLED" ? "Habilitar" : "Deshabilitar"}
          </DropdownMenuItem>
        )}
        {user.status === "PENDING_ACTIVATION" && (
          <DropdownMenuItem
            onSelect={() =>
              resend.mutate(user.id, {
                onSuccess: () => toast.success("Enlace de activación reenviado."),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            Reenviar activación
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UsersManager() {
  const [search, setSearch] = useState("")
  const [role, setRole] = useState<Role | "">("")
  const [status, setStatus] = useState<UserStatus | "">("")
  const [page, setPage] = useState(1)
  const [rolesFor, setRolesFor] = useState<UserAdminOut | null>(null)
  const [statusFor, setStatusFor] = useState<UserAdminOut | null>(null)

  const q = useDebouncedValue(search, 300)
  const { data, isPending, isError, error, isFetching } = useUsers({ q, role, status, page })

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <div className="space-y-4">
      <form role="search" className="flex flex-wrap items-end gap-3" onSubmit={(e) => e.preventDefault()}>
        <div className="min-w-56 flex-1 space-y-1">
          <Label htmlFor="user-search">Buscar</Label>
          <Input
            id="user-search"
            type="search"
            placeholder="Nombre o correo"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="user-role">Rol</Label>
          <select
            id="user-role"
            className={selectClass}
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role | "")
              setPage(1)
            }}
          >
            <option value="">Todos</option>
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="user-status">Estado</Label>
          <select
            id="user-status"
            className={selectClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as UserStatus | "")
              setPage(1)
            }}
          >
            <option value="">Todos</option>
            {(Object.keys(STATUS_UI) as UserStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_UI[s].label}</option>
            ))}
          </select>
        </div>
      </form>

      {isPending ? (
        <p role="status" className="py-8 text-center text-muted-foreground">Cargando usuarios…</p>
      ) : isError ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">
          {errorMessage(error)}
        </p>
      ) : data.items.length === 0 ? (
        <p role="status" className="rounded-md border border-dashed py-10 text-center text-muted-foreground">
          No se encontraron usuarios con esos filtros.
        </p>
      ) : (
        <div
          role="region"
          aria-label="Tabla de usuarios"
          tabIndex={0}
          className={cn("rounded-md border", isFetching && "opacity-70")}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Último ingreso</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.full_name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.org_unit?.name ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.roles.map((r) => (
                        <Badge key={r} variant="outline">{ROLE_LABELS[r as Role] ?? r}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_UI[user.status].className}>{STATUS_UI[user.status].label}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(user.last_login_at)}</TableCell>
                  <TableCell>
                    <RowActions user={user} onRoles={() => setRolesFor(user)} onStatus={() => setStatusFor(user)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {data && data.total > 0 && (
        <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p aria-live="polite">
            {data.total} {data.total === 1 ? "usuario" : "usuarios"} · Página {data.page} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </div>
        </nav>
      )}

      {rolesFor && <RolesDialog user={rolesFor} onClose={() => setRolesFor(null)} />}
      {statusFor && <StatusDialog user={statusFor} onClose={() => setStatusFor(null)} />}
    </div>
  )
}
