import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { FormAlert, TextAreaField, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import type { SpaceAdminOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import { Label } from "@/shared/components/ui/label"
import { shortTime } from "../format"
import { useUpdateSpace } from "../hooks"
import { spaceSchema, type SpaceForm } from "../schemas"

const num = (v: number | null) => (v === null ? "" : String(v))
const toNum = (v: string) => (v === "" ? null : Number(v))
const toText = (v: string) => v || null

export function SpaceDialog({ space, onClose }: { space: SpaceAdminOut; onClose: () => void }) {
  const update = useUpdateSpace()
  const pool = space.capacity_mode === "POOL"
  const schema = useMemo(() => spaceSchema(pool), [pool])
  const form = useForm<SpaceForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: space.name,
      description: space.description ?? "",
      location: space.location ?? "",
      photoUrl: space.photo_url ?? "",
      capacity: num(space.capacity),
      allowExternal: space.allow_external,
      active: space.active,
      openTime: shortTime(space.open_time),
      closeTime: shortTime(space.close_time),
      minAdvance: num(space.min_advance_minutes),
      responseSla: num(space.response_sla_minutes),
      cancelMin: num(space.cancel_min_minutes),
    },
  })
  const errors = form.formState.errors
  const flags = useWatch({ control: form.control, name: ["allowExternal", "active"] })
  const flag = (name: "allowExternal" | "active", id: string, label: string) => (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={name === "active" ? flags[1] : flags[0]} onCheckedChange={(c) => form.setValue(name, c === true, { shouldDirty: true })} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  )

  // Los campos vacíos de horario y plazos vuelven al valor general (null).
  const submit = form.handleSubmit((v) =>
    update.mutate(
      {
        id: space.id,
        name: v.name,
        description: toText(v.description),
        location: toText(v.location),
        photo_url: toText(v.photoUrl),
        capacity: toNum(v.capacity),
        allow_external: v.allowExternal,
        active: v.active,
        open_time: toText(v.openTime),
        close_time: toText(v.closeTime),
        min_advance_minutes: toNum(v.minAdvance),
        response_sla_minutes: toNum(v.responseSla),
        cancel_min_minutes: toNum(v.cancelMin),
      },
      {
        onSuccess: () => {
          toast.success("Espacio actualizado.")
          onClose()
        },
      },
    ),
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Editar espacio {space.code}</DialogTitle>
            <DialogDescription>Deja vacíos el horario y los plazos para usar los parámetros generales.</DialogDescription>
          </DialogHeader>
          <FormAlert message={update.isError ? errorMessage(update.error) : null} />
          <TextField label="Nombre" error={errors.name?.message} {...form.register("name")} />
          <TextAreaField label="Descripción" optional error={errors.description?.message} {...form.register("description")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Ubicación" optional error={errors.location?.message} {...form.register("location")} />
            <TextField
              label={pool ? "Plazas" : "Capacidad (personas)"}
              optional={!pool}
              type="number"
              min={1}
              error={errors.capacity?.message}
              {...form.register("capacity")}
            />
          </div>
          <TextField label="Foto (dirección web)" optional type="url" error={errors.photoUrl?.message} {...form.register("photoUrl")} />
          <div className="flex flex-wrap gap-6">
            {flag("allowExternal", "space-external", "Permite solicitantes externos")}
            {flag("active", "space-active", "Activo")}
          </div>
          <fieldset className="space-y-3 rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Horario propio</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Apertura" optional type="time" error={errors.openTime?.message} {...form.register("openTime")} />
              <TextField label="Cierre" optional type="time" error={errors.closeTime?.message} {...form.register("closeTime")} />
            </div>
          </fieldset>
          <fieldset className="space-y-3 rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Plazos propios (minutos)</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField label="Anticipación" optional type="number" min={0} error={errors.minAdvance?.message} {...form.register("minAdvance")} />
              <TextField label="Respuesta" optional type="number" min={0} error={errors.responseSla?.message} {...form.register("responseSla")} />
              <TextField label="Cancelación" optional type="number" min={0} error={errors.cancelMin?.message} {...form.register("cancelMin")} />
            </div>
          </fieldset>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Guardando…" : "Guardar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
