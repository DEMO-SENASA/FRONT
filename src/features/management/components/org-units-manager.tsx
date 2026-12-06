import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { FormAlert, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import type { OrgUnitAdminOut } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import { Label } from "@/shared/components/ui/label"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table"
import { useAdminOrgUnits, useCreateOrgUnit, useUpdateOrgUnit } from "../hooks"
import { orgUnitSchema, type OrgUnitForm } from "../schemas"

function OrgUnitDialog({ unit, onClose }: { unit: OrgUnitAdminOut | null; onClose: () => void }) {
  const create = useCreateOrgUnit()
  const update = useUpdateOrgUnit()
  const mutation = unit ? update : create
  const form = useForm<OrgUnitForm>({
    resolver: zodResolver(orgUnitSchema),
    defaultValues: { code: unit?.code ?? "", name: unit?.name ?? "", active: unit?.active ?? true },
  })
  const errors = form.formState.errors
  const active = useWatch({ control: form.control, name: "active" })
  const done = () => {
    toast.success(unit ? "Unidad actualizada." : "Unidad creada.")
    onClose()
  }
  const submit = form.handleSubmit((v) =>
    unit
      ? update.mutate({ id: unit.id, code: v.code, name: v.name, active: v.active }, { onSuccess: done })
      : create.mutate({ code: v.code, name: v.name }, { onSuccess: done }),
  )
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{unit ? "Editar unidad orgánica" : "Nueva unidad orgánica"}</DialogTitle>
            <DialogDescription>Las unidades inactivas ya no se ofrecen al registrarse; no se pueden eliminar.</DialogDescription>
          </DialogHeader>
          <FormAlert message={mutation.isError ? errorMessage(mutation.error) : null} />
          <TextField label="Código" error={errors.code?.message} {...form.register("code")} />
          <TextField label="Nombre" error={errors.name?.message} {...form.register("name")} />
          {unit && (
            <div className="flex items-center gap-2">
              <Checkbox id="unit-active" checked={active} onCheckedChange={(c) => form.setValue("active", c === true, { shouldDirty: true })} />
              <Label htmlFor="unit-active">Activa</Label>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Guardando…" : "Guardar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function OrgUnitsManager() {
  const { data, isPending, isError, error } = useAdminOrgUnits()
  const [editing, setEditing] = useState<OrgUnitAdminOut | "new" | null>(null)
  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setEditing("new")}>Nueva unidad</Button>
      {isPending ? (
        <ListSkeleton label="Cargando unidades…" />
      ) : isError ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{errorMessage(error)}</p>
      ) : (
        <div role="region" aria-label="Tabla de unidades orgánicas" tabIndex={0} className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.code}</TableCell>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>
                    <Badge className={u.active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"}>{u.active ? "Activa" : "Inactiva"}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="outline" size="sm" aria-label={`Editar ${u.name}`} onClick={() => setEditing(u)}>Editar</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {editing && <OrgUnitDialog unit={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
