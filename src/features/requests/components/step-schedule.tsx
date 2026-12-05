import { useMemo, useState, type FormEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { FormAlert, SelectField, TextField } from "@/features/auth/components/form-fields"
import { useAvailability } from "@/features/catalog/hooks"
import type { Service, SpaceOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { addDays, formatLimaDate, halfHourSlots, minStartFor, minutesToTime, timeToMinutes, toLimaISO } from "@/shared/lib/lima-time"
import { cn } from "@/shared/lib/utils"
import {
  buildSlots,
  firstBookableDate,
  firstCheckInDate,
  rangeIsFree,
  validateSchedule,
  type ScheduleValues,
  type Slot,
} from "../schedule"
import { CHECK_IN_TIME, CHECK_OUT_TIME, MAX_NIGHTS } from "../schemas"
import { StepActions } from "./wizard-ui"

type Props = {
  service: Service
  space: SpaceOut | undefined
  value: ScheduleValues
  serverError?: string | null
  onBack?: () => void
  onNext: (values: ScheduleValues) => void
}

const STATUS_LABEL = { free: "Libre", reserved: "Ocupado", blocked: "Bloqueado", past: "No disponible", full: "Sin plazas" } as const

function SlotGrid({
  slots,
  start,
  end,
  pool,
  onPick,
}: {
  slots: Slot[]
  start: string
  end: string
  pool: boolean
  onPick: (time: string) => void
}) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label="Franjas de 30 minutos">
      {slots.map((slot) => {
        const selected = !!start && !!end && slot.time >= start && slot.time < end
        const label = slot.status === "free" && pool && slot.free !== null ? `${slot.free} libres` : STATUS_LABEL[slot.status]
        const next = minutesToTime(timeToMinutes(slot.time) + 30)
        return (
          <li key={slot.time}>
            <button
              type="button"
              disabled={slot.status !== "free"}
              aria-pressed={selected}
              aria-label={`${slot.time} a ${next}, ${label}`}
              onClick={() => onPick(slot.time)}
              className={cn(
                "flex min-h-11 w-full flex-col items-center justify-center rounded-md border px-1 py-1 text-sm outline-none",
                "focus-visible:ring-[3px] focus-visible:ring-ring/50",
                slot.status === "free" && !selected && "bg-background hover:bg-accent",
                selected && "border-primary bg-primary text-primary-foreground",
                slot.status === "reserved" && "border-danger/40 bg-danger-soft text-danger",
                slot.status === "full" && "border-danger/40 bg-danger-soft text-danger",
                slot.status === "blocked" && "border-warning/40 bg-warning-soft text-warning",
                slot.status === "past" && "bg-muted text-muted-foreground",
              )}
            >
              <span className="font-semibold">{slot.time}</span>
              <span className="text-xs" aria-hidden="true">{label}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function StepSchedule({ service, space, value, serverError, onBack, onNext }: Props) {
  const lodging = service === "HOSPEDAJE"
  const pool = space?.capacity_mode === "POOL"
  const minAdvance = space?.min_advance_minutes ?? 0
  const [now] = useState(() => new Date())
  const [values, setValues] = useState<ScheduleValues>(() => ({
    ...value,
    date: value.date || (lodging ? "" : firstBookableDate(minAdvance, now)),
  }))
  const [submitted, setSubmitted] = useState(false)
  const set = (patch: Partial<ScheduleValues>) => setValues((v) => ({ ...v, ...patch }))

  const nights = lodging && values.checkIn && values.checkOut ? (Date.parse(values.checkOut) - Date.parse(values.checkIn)) / 86_400_000 : 0
  const range = lodging
    ? { enabled: nights > 0 && nights <= MAX_NIGHTS, from: toLimaISO(values.checkIn || "1970-01-01", "00:00"), to: toLimaISO(values.checkOut || "1970-01-02", "00:00") }
    : { enabled: !!values.date, from: toLimaISO(values.date || "1970-01-01", "00:00"), to: toLimaISO(addDays(values.date || "1970-01-01", 1), "00:00") }
  const availability = useAvailability({
    spaceId: lodging ? undefined : space?.id,
    service: lodging ? service : undefined,
    from: range.from,
    to: range.to,
    enabled: range.enabled && !!space,
  })

  const ctx = { service, space, availability: availability.data, loading: availability.isLoading, now }
  const errors = validateSchedule(values, ctx)
  const units = Number(values.units) || 1
  const slots = useMemo(
    () => (space && !lodging && values.date ? buildSlots(values.date, space, availability.data, minStartFor(minAdvance, now), pool ? units : 1) : []),
    [space, lodging, values.date, availability.data, minAdvance, now, pool, units],
  )
  // Errores de fecha/anticipación se muestran al instante; el resto al intentar avanzar.
  const show = (key: keyof ScheduleValues, always = false) => (submitted || always ? errors[key] : undefined)

  function pick(time: string) {
    const next = minutesToTime(timeToMinutes(time) + 30)
    const extend = values.startTime && values.endTime && values.endTime === minutesToTime(timeToMinutes(values.startTime) + 30) && time > values.startTime
    // Un segundo toque posterior amplía la selección hasta esa franja, si todo el tramo está libre.
    if (extend && rangeIsFree(slots, values.startTime, next)) set({ endTime: next })
    else set({ startTime: time, endTime: next })
  }

  function onStart(time: string) {
    const stillValid = time && values.endTime > time && rangeIsFree(slots, time, values.endTime)
    set({ startTime: time, endTime: stillValid ? values.endTime : time ? minutesToTime(timeToMinutes(time) + 30) : "" })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateSchedule(values, { ...ctx, now: new Date() })).length === 0) onNext(values)
  }

  const times = space ? halfHourSlots(space.open_time, space.close_time) : []
  const minDate = lodging ? firstCheckInDate(minAdvance, now) : firstBookableDate(minAdvance, now)
  const freeToday = slots.length ? Math.max(0, ...slots.map((s) => s.free ?? 0)) : null

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormAlert message={serverError} />
      {!space && <FormAlert message="No pudimos cargar la información del espacio. Recarga la página." />}

      {lodging ? (
        <>
          <p className="text-sm text-muted-foreground">
            Ingreso desde las {CHECK_IN_TIME} y salida hasta las {CHECK_OUT_TIME}.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Fecha de ingreso"
              type="date"
              min={minDate}
              value={values.checkIn}
              error={show("checkIn", !!values.checkIn)}
              onChange={(e) => set({ checkIn: e.target.value, checkOut: values.checkOut <= e.target.value ? "" : values.checkOut })}
            />
            <TextField
              label="Fecha de salida"
              type="date"
              min={values.checkIn ? addDays(values.checkIn, 1) : minDate}
              value={values.checkOut}
              error={show("checkOut")}
              onChange={(e) => set({ checkOut: e.target.value })}
            />
          </div>
          <TextField
            label="Número de habitaciones"
            type="number"
            inputMode="numeric"
            min={1}
            value={values.units}
            error={show("units")}
            onChange={(e) => set({ units: e.target.value })}
          />
          {availability.isLoading && <p role="status" className="text-sm text-muted-foreground">Consultando disponibilidad…</p>}
          {availability.data && availability.data.nights.length > 0 && (
            <section aria-label="Habitaciones libres por noche">
              <h3 className="mb-2 text-sm font-semibold">Habitaciones libres por noche</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {availability.data.nights.map((n) => (
                  <li
                    key={n.date}
                    className={cn("flex justify-between rounded-md border px-3 py-2 text-sm", n.free_rooms < units && "border-danger/40 bg-danger-soft text-danger")}
                  >
                    <span>{formatLimaDate(n.date)}</span>
                    <span className="font-medium">{n.free_rooms} de {n.total_rooms}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <>
          <div className="flex items-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Día anterior"
              disabled={!values.date || values.date <= minDate}
              onClick={() => set({ date: addDays(values.date, -1), startTime: "", endTime: "" })}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <div className="flex-1">
              <TextField
                label="Fecha"
                type="date"
                min={minDate}
                value={values.date}
                error={show("date", !!values.date)}
                onChange={(e) => set({ date: e.target.value, startTime: "", endTime: "" })}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Día siguiente"
              disabled={!values.date}
              onClick={() => set({ date: addDays(values.date, 1), startTime: "", endTime: "" })}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>

          {pool && (
            <TextField
              label="Cantidad de plazas"
              type="number"
              inputMode="numeric"
              min={1}
              max={space?.capacity ?? undefined}
              hint={space?.capacity ? `Hasta ${space.capacity} plazas.` : undefined}
              value={values.units}
              error={show("units")}
              onChange={(e) => set({ units: e.target.value })}
            />
          )}

          {values.date && space && (
            <section aria-label="Disponibilidad del día" className="space-y-2">
              <h3 className="text-sm font-semibold">
                Disponibilidad del {formatLimaDate(values.date)} ({space.open_time} a {space.close_time})
              </h3>
              {availability.isLoading && <p role="status" className="text-sm text-muted-foreground">Consultando disponibilidad…</p>}
              {availability.isError && (
                <p role="alert" className="text-sm text-warning">No pudimos consultar la disponibilidad; la verificaremos al enviar.</p>
              )}
              <SlotGrid slots={slots} start={values.startTime} end={values.endTime} pool={pool} onPick={pick} />
              {pool && freeToday !== null && <p className="text-sm text-muted-foreground">Máximo de plazas libres en una franja: {freeToday}.</p>}
            </section>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Hora de inicio" value={values.startTime} error={show("startTime")} onChange={(e) => onStart(e.target.value)}>
              <option value="">Elige la hora</option>
              {slots.map((s) => (
                <option key={s.time} value={s.time} disabled={s.status !== "free"}>
                  {s.time}{s.status === "free" ? "" : ` (${STATUS_LABEL[s.status].toLowerCase()})`}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Hora de fin"
              value={values.endTime}
              error={show("endTime")}
              disabled={!values.startTime}
              onChange={(e) => set({ endTime: e.target.value })}
            >
              <option value="">Elige la hora</option>
              {times
                .filter((t) => values.startTime && t > values.startTime)
                .map((t) => (
                  <option key={t} value={t} disabled={!rangeIsFree(slots, values.startTime, t)}>
                    {t}
                  </option>
                ))}
            </SelectField>
          </div>
        </>
      )}
      <StepActions onBack={onBack} />
    </form>
  )
}
