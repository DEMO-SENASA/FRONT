import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { FormAlert, SelectField, TextAreaField, TextField } from "@/features/auth/components/form-fields"
import { useSpaces } from "@/features/catalog/hooks"
import { requestErrorMessage } from "@/features/requests/errors"
import type { StaffRequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import { Label } from "@/shared/components/ui/label"
import { limaDateOf, limaTimeOf, toLimaISO } from "@/shared/lib/lima-time"
import { scheduleSlots } from "../schedule-slots"
import { SIMPLE_ACTIONS, type SimpleAction } from "../actions"
import { useStaffAction } from "../hooks"
import { approveSchema, MAX_TEXT, rescheduleSchema, textSchema, type ApproveForm, type RescheduleForm, type TextForm } from "../schemas"

/** `onDone`: se llama tras resolver la solicitud (aprobar, rechazar, observar o derivar) para ofrecer la siguiente. */
type BaseProps = { request: StaffRequestDetailOut; open: boolean; onOpenChange: (open: boolean) => void; onDone?: (message: string) => void }

function useErrorText(error: unknown): string | null {
  const { data: spaces = [] } = useSpaces()
  return error ? requestErrorMessage(error, spaces) : null
}

function Footer({ pending, submit, pendingLabel, destructive, onCancel }: { pending: boolean; submit: string; pendingLabel: string; destructive?: boolean; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
        Volver
      </Button>
      <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>
        {pending ? pendingLabel : submit}
      </Button>
    </DialogFooter>
  )
}

/** Acciones con motivo, nota opcional o solo confirmación. */
export function SimpleActionDialog({ action, request, open, onOpenChange, onDone }: BaseProps & { action: SimpleAction }) {
  const cfg = SIMPLE_ACTIONS[action]
  const mutation = useStaffAction(request.id, action)
  const form = useForm<TextForm>({ resolver: zodResolver(textSchema(cfg.field === "reason")), defaultValues: { text: "" } })
  const error = useErrorText(mutation.error)

  function close(next: boolean) {
    if (!next) {
      form.reset()
      mutation.reset()
    }
    onOpenChange(next)
  }

  const submit = form.handleSubmit(({ text }) => {
    const body = cfg.field === "reason" ? { reason: text } : cfg.field === "note" ? { note: text || undefined } : undefined
    mutation.mutate(body, {
      onSuccess: () => {
        toast.success(cfg.success)
        if (action !== "start-review" && action !== "cancel") onDone?.(cfg.success)
        close(false)
      },
    })
  })

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {cfg.title} {request.code}
            </DialogTitle>
            <DialogDescription>{cfg.description}</DialogDescription>
          </DialogHeader>
          <FormAlert message={error} />
          {cfg.field !== "none" && (
            <TextAreaField label={cfg.label ?? "Motivo"} optional={cfg.field === "note"} maxLength={MAX_TEXT} error={form.formState.errors.text?.message} {...form.register("text")} />
          )}
          <Footer pending={mutation.isPending} submit={cfg.submit} pendingLabel={cfg.pending} destructive={cfg.destructive} onCancel={() => close(false)} />
        </form>
      </DialogContent>
    </Dialog>
  )
}

type Room = { id: string; name: string }

/** Habitaciones del catálogo; `only` limita a las ids indicadas. */
function useRooms(only?: string[] | null): Room[] {
  const { data: spaces = [] } = useSpaces()
  return useMemo(() => {
    const rooms = spaces.filter((s) => s.service === "HOSPEDAJE")
    if (only == null) return rooms.map((s) => ({ id: s.id, name: s.name }))
    return only.map((id) => ({ id, name: rooms.find((s) => s.id === id)?.name ?? "Habitación" }))
  }, [spaces, only])
}

function RoomPicker({ rooms, value, onChange, count, error }: { rooms: Room[]; value: string[]; onChange: (ids: string[]) => void; count: number; error?: string }) {
  return (
    <fieldset className="space-y-2" aria-describedby={error ? "rooms-error" : undefined}>
      <legend className="text-sm font-medium">
        Habitaciones ({value.length} de {count})
      </legend>
      {rooms.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay habitaciones libres para ese periodo.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rooms.map((room) => (
            <li key={room.id} className="flex items-center gap-2">
              <Checkbox
                id={`room-${room.id}`}
                checked={value.includes(room.id)}
                onCheckedChange={(checked) => onChange(checked === true ? [...value, room.id] : value.filter((id) => id !== room.id))}
              />
              <Label htmlFor={`room-${room.id}`}>{room.name}</Label>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id="rooms-error" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}

export function ApproveDialog({ request, open, onOpenChange, onDone }: BaseProps) {
  const lodging = request.service === "HOSPEDAJE"
  const mutation = useStaffAction(request.id, "approve")
  const rooms = useRooms(lodging ? (request.conflicts.free_room_ids ?? []) : null)
  const schema = useMemo(() => approveSchema(lodging ? request.requested_units : null), [lodging, request.requested_units])
  const form = useForm<ApproveForm>({ resolver: zodResolver(schema), defaultValues: { note: "", roomIds: [] } })
  const error = useErrorText(mutation.error)
  const roomIds = useWatch({ control: form.control, name: "roomIds" })
  // El ADMIN puede aprobar sin derivar a DELYC; queda registrado en el historial.
  const direct = request.status !== "DERIVADA"

  function close(next: boolean) {
    if (!next) {
      form.reset()
      mutation.reset()
    }
    onOpenChange(next)
  }

  const submit = form.handleSubmit(({ note, roomIds: ids }) =>
    mutation.mutate(
      { note: note || undefined, room_ids: lodging ? ids : undefined },
      {
        onSuccess: () => {
          toast.success("Solicitud aprobada. Se avisó al solicitante.")
          onDone?.("Solicitud aprobada. Se avisó al solicitante.")
          close(false)
        },
      },
    ),
  )

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Aprobar solicitud {request.code}</DialogTitle>
            <DialogDescription>
              {lodging ? `Elige las ${request.requested_units} habitaciones a asignar. ` : ""}El solicitante recibirá la aprobación por correo.
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={error} />
          {direct && (
            <p role="note" className="rounded-md border border-warning/40 bg-warning-soft p-3 text-sm">
              Aprobación directa: se omite la derivación a DELYC y quedará registrada en el historial.
            </p>
          )}
          {lodging && (
            <RoomPicker
              rooms={rooms}
              count={request.requested_units}
              value={roomIds}
              onChange={(ids) => form.setValue("roomIds", ids, { shouldValidate: form.formState.isSubmitted })}
              error={form.formState.errors.roomIds?.message}
            />
          )}
          <TextAreaField label="Nota para el solicitante" optional maxLength={MAX_TEXT} error={form.formState.errors.note?.message} {...form.register("note")} />
          <Footer pending={mutation.isPending} submit={direct ? "Aprobar directamente" : "Aprobar"} pendingLabel="Aprobando…" onCancel={() => close(false)} />
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RescheduleDialog({ request, open, onOpenChange }: BaseProps) {
  const lodging = request.service === "HOSPEDAJE"
  const mutation = useStaffAction(request.id, "reschedule")
  const rooms = useRooms(null)
  const { data: catalog = [] } = useSpaces()
  const slots = useMemo(() => scheduleSlots(request, catalog), [request, catalog])
  const schema = useMemo(() => rescheduleSchema(lodging, request.requested_units), [lodging, request.requested_units])
  const assignedRooms = request.assignments.map((a) => a.space.id)
  const defaults: RescheduleForm = {
    date: limaDateOf(new Date(request.start_at)),
    startTime: limaTimeOf(new Date(request.start_at)),
    endTime: limaTimeOf(new Date(request.end_at)),
    checkIn: request.check_in_date ?? "",
    checkOut: request.check_out_date ?? "",
    roomIds: lodging ? assignedRooms : [],
    reason: "",
  }
  const form = useForm<RescheduleForm>({ resolver: zodResolver(schema), defaultValues: defaults })
  const errors = form.formState.errors
  const selectedRooms = useWatch({ control: form.control, name: "roomIds" })
  const error = useErrorText(mutation.error)

  function close(next: boolean) {
    if (!next) {
      form.reset(defaults)
      mutation.reset()
    }
    onOpenChange(next)
  }

  const submit = form.handleSubmit((v) =>
    mutation.mutate(
      lodging
        ? { check_in_date: v.checkIn, check_out_date: v.checkOut, room_ids: v.roomIds, reason: v.reason }
        : { start_at: toLimaISO(v.date, v.startTime), end_at: toLimaISO(v.date, v.endTime), reason: v.reason },
      {
        onSuccess: () => {
          toast.success("Solicitud reprogramada. Se avisó al solicitante.")
          close(false)
        },
      },
    ),
  )

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Reprogramar solicitud {request.code}</DialogTitle>
            <DialogDescription>Indica la nueva fecha y el motivo. El solicitante recibirá el cambio por correo.</DialogDescription>
          </DialogHeader>
          <FormAlert message={error} />
          {lodging ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Nuevo ingreso" type="date" error={errors.checkIn?.message} {...form.register("checkIn")} />
                <TextField label="Nueva salida" type="date" error={errors.checkOut?.message} {...form.register("checkOut")} />
              </div>
              <RoomPicker
                rooms={rooms}
                count={request.requested_units}
                value={selectedRooms}
                onChange={(ids) => form.setValue("roomIds", ids, { shouldValidate: form.formState.isSubmitted })}
                error={errors.roomIds?.message}
              />
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField label="Nueva fecha" type="date" error={errors.date?.message} {...form.register("date")} />
              <SelectField label="Inicio" error={errors.startTime?.message} {...form.register("startTime")}>
                {slots.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </SelectField>
              <SelectField label="Fin" error={errors.endTime?.message} {...form.register("endTime")}>
                {slots.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </SelectField>
            </div>
          )}
          <TextAreaField label="Motivo de la reprogramación" maxLength={MAX_TEXT} error={errors.reason?.message} {...form.register("reason")} />
          <Footer pending={mutation.isPending} submit="Reprogramar" pendingLabel="Reprogramando…" onCancel={() => close(false)} />
        </form>
      </DialogContent>
    </Dialog>
  )
}
