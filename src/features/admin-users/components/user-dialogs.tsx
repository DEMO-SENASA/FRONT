import { useState } from "react"
import { toast } from "sonner"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import type { Role, UserAdminOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { Label } from "@/shared/components/ui/label"
import { ROLE_LABELS } from "../roles"
import { useSetRoles, useUpdateUser } from "../hooks"

const ASSIGNABLE: Role[] = ["REVISOR", "APROBADOR", "ADMIN"]

export function RolesDialog({ user, onClose }: { user: UserAdminOut; onClose: () => void }) {
  const setRoles = useSetRoles()
  const [selected, setSelected] = useState<Role[]>(() => user.roles.filter((r): r is Role => r in ROLE_LABELS))

  const toggle = (role: Role, checked: boolean) =>
    setSelected((prev) => (checked ? [...prev, role] : prev.filter((r) => r !== role)))

  const save = () =>
    setRoles.mutate(
      { id: user.id, roles: ["SOLICITANTE", ...selected.filter((r) => r !== "SOLICITANTE")] },
      {
        onSuccess: () => {
          toast.success("Roles actualizados.")
          onClose()
        },
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar roles</DialogTitle>
          <DialogDescription>{user.full_name} · {user.email}</DialogDescription>
        </DialogHeader>
        <FormAlert message={setRoles.isError ? errorMessage(setRoles.error) : null} />
        <fieldset className="space-y-3">
          <legend className="sr-only">Roles del usuario</legend>
          <div className="flex items-center gap-2">
            <Checkbox id="role-SOLICITANTE" checked disabled aria-describedby="role-solicitante-note" />
            <Label htmlFor="role-SOLICITANTE">{ROLE_LABELS.SOLICITANTE}</Label>
            <span id="role-solicitante-note" className="text-sm text-muted-foreground">
              Todos los usuarios pueden solicitar
            </span>
          </div>
          {ASSIGNABLE.map((role) => (
            <div key={role} className="flex items-center gap-2">
              <Checkbox
                id={`role-${role}`}
                checked={selected.includes(role)}
                onCheckedChange={(checked) => toggle(role, checked === true)}
              />
              <Label htmlFor={`role-${role}`}>{ROLE_LABELS[role]}</Label>
            </div>
          ))}
        </fieldset>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={setRoles.isPending} onClick={save}>
            {setRoles.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function StatusDialog({ user, onClose }: { user: UserAdminOut; onClose: () => void }) {
  const update = useUpdateUser()
  const disabling = user.status !== "DISABLED"

  const confirm = () =>
    update.mutate(
      { id: user.id, status: disabling ? "DISABLED" : "ACTIVE" },
      {
        onSuccess: () => {
          toast.success(disabling ? "Usuario deshabilitado." : "Usuario habilitado.")
          onClose()
        },
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{disabling ? "Deshabilitar usuario" : "Habilitar usuario"}</DialogTitle>
          <DialogDescription>
            {disabling
              ? `${user.full_name} no podrá ingresar al sistema hasta que lo habilites de nuevo.`
              : `${user.full_name} podrá ingresar nuevamente al sistema.`}
          </DialogDescription>
        </DialogHeader>
        <FormAlert message={update.isError ? errorMessage(update.error) : null} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            type="button"
            variant={disabling ? "destructive" : "default"}
            disabled={update.isPending}
            onClick={confirm}
          >
            {disabling ? "Deshabilitar" : "Habilitar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
