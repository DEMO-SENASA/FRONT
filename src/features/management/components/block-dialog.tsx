import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { FormAlert, SelectField, TextAreaField, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useSpaces } from "@/features/catalog/hooks"
import type { BlockOut, BlockResultOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import { limaDateOf, limaTimeOf, toLimaISO } from "@/shared/lib/lima-time"
import { useCreateBlock, useDeleteBlock, useUpdateBlock } from "../hooks"
import { blockSchema, type BlockForm } from "../schemas"

/** ISO → valor de `datetime-local` en hora de Lima. */
const toLocal = (iso: string) => `${limaDateOf(new Date(iso))}T${limaTimeOf(new Date(iso))}`
/** Valor de `datetime-local` (hora de Lima) → ISO con offset. */
const fromLocal = (value: string) => {
  const [date = "", time = ""] = value.split("T")
  return toLimaISO(date, time)
}

export function BlockDialog({ block, onClose, onSaved }: { block: BlockOut | null; onClose: () => void; onSaved: (r: BlockResultOut) => void }) {
  const { data: spaces = [] } = useSpaces()
  const create = useCreateBlock()
  const update = useUpdateBlock()
  const mutation = block ? update : create
  const form = useForm<BlockForm>({
    resolver: zodResolver(blockSchema),
    defaultValues: {
      spaceId: block?.space_id ?? "",
      start: block ? toLocal(block.start_at) : "",
      end: block ? toLocal(block.end_at) : "",
      reason: block?.reason ?? "",
    },
  })
  const errors = form.formState.errors

  const submit = form.handleSubmit((v) => {
    const body = { space_id: v.spaceId || null, start_at: fromLocal(v.start), end_at: fromLocal(v.end), reason: v.reason }
    const options = { onSuccess: onSaved }
    if (block) update.mutate({ id: block.id, ...body }, options)
    else create.mutate(body, options)
  })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{block ? "Editar bloqueo" : "Nuevo bloqueo"}</DialogTitle>
            <DialogDescription>
              Un bloqueo cierra el espacio en ese rango. Las reservas ya aprobadas no se cancelan: al guardar verás cuáles quedan afectadas.
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={mutation.isError ? errorMessage(mutation.error) : null} />
          <SelectField label="Espacio" {...form.register("spaceId")}>
            <option value="">Todos los espacios</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </SelectField>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Inicio" type="datetime-local" error={errors.start?.message} {...form.register("start")} />
            <TextField label="Fin" type="datetime-local" error={errors.end?.message} {...form.register("end")} />
          </div>
          <TextAreaField label="Motivo" maxLength={300} error={errors.reason?.message} {...form.register("reason")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Guardando…" : "Guardar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteBlockDialog({ block, onClose }: { block: BlockOut; onClose: () => void }) {
  const remove = useDeleteBlock()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar bloqueo</DialogTitle>
          <DialogDescription>
            Se liberará el espacio en ese rango: «{block.reason}». Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <FormAlert message={remove.isError ? errorMessage(remove.error) : null} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(block.id, { onSuccess: onClose })}>
            {remove.isPending ? "Eliminando…" : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
