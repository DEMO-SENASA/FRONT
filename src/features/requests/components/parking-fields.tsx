import { Car, Info, Minus, Plus, Trash2 } from "lucide-react"
import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form"
import { FormAlert } from "@/features/auth/components/form-fields"
import { Button } from "@/shared/components/ui/button"
import { Input } from "@/shared/components/ui/input"
import { Switch } from "@/shared/components/ui/switch"
import { cn } from "@/shared/lib/utils"
import { VehicleImport } from "./vehicle-import"
import { emptyVehicle, MAX_PLATE_DESCRIPTION, parkingNotice, type ActivityValues } from "../schemas"

type Props = {
  control: Control<ActivityValues>
  register: UseFormRegister<ActivityValues>
  errors: FieldErrors<ActivityValues>
  /** `addon`: opción de estacionamiento del auditorio; `solo`: solicitud de estacionamiento (plazas ya elegidas en el horario). */
  mode: "addon" | "solo"
  /** Plazas del estacionamiento en total (tope de la cantidad en `addon`). */
  capacity: number
  /** Plazas pedidas en el modo `solo`. */
  units?: number
  /** Sube el número de plazas (tras importar más vehículos que plazas). */
  onPlacesChange: (places: number) => void
}

const iconBadge = "flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
const tile = "flex min-h-11 items-center gap-3 rounded-lg border border-input bg-card p-4 text-left transition-colors outline-none hover:border-primary/40 hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"

/** Barra de progreso decorativa (el dato accesible va en el texto o en el `meter`). */
function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div aria-hidden="true" className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Medidor de plazas pedidas sobre la capacidad total. */
function PlacesMeter({ value, capacity }: { value: number; capacity: number }) {
  const now = Math.min(Math.max(value, 0), capacity)
  const pct = capacity > 0 ? (now / capacity) * 100 : 0
  return (
    <div className="flex-1 space-y-1.5">
      <p className="text-sm font-medium tabular-nums">
        {now} de {capacity} plazas
      </p>
      <div role="meter" aria-label="Plazas solicitadas" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={now} aria-valuetext={`${now} de ${capacity} plazas`} className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Estacionamiento: número de plazas (solo como adicional) y lista opcional de vehículos (máximo = plazas). */
export function ParkingFields({ control, register, errors, mode, capacity, units = 0, onPlacesChange }: Props) {
  const { fields, append, remove, replace } = useFieldArray({ control, name: "parking.vehicles" })
  const enabled = useWatch({ control, name: "parking.enabled" })
  const count = Number(useWatch({ control, name: "parking.count" }))
  const addon = mode === "addon"
  const places = addon ? (Number.isInteger(count) && count > 0 ? count : 0) : units
  const max = addon ? (places > 0 ? Math.min(places, capacity) : capacity) : units
  const open = !addon || enabled
  const parkingErrors = errors.parking
  const listError = parkingErrors?.vehicles?.root?.message ?? (typeof parkingErrors?.vehicles?.message === "string" ? parkingErrors.vehicles.message : undefined)
  const full = fields.length >= max

  return (
    <div className={cn("rounded-xl border bg-card transition-shadow motion-reduce:transition-none", addon && enabled && "border-primary ring-2 ring-primary/20")}>
      <div className="relative flex items-center gap-3 p-4">
        <span className={iconBadge}>
          <Car className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {addon ? (
            // La etiqueta cubre toda la tarjeta (after:inset-0) para que cualquier clic active el interruptor.
            <label htmlFor="parking_enabled" className="block cursor-pointer font-heading font-semibold after:absolute after:inset-0 after:content-['']">
              Estacionamiento para tu evento
              <span className="block text-sm font-normal text-muted-foreground">Mismo horario del auditorio · hasta {capacity} vehículos</span>
            </label>
          ) : (
            <>
              <h3 className="font-heading font-semibold">Vehículos y plazas</h3>
              <p className="text-sm text-muted-foreground">Registra los vehículos que usarán las plazas pedidas.</p>
            </>
          )}
        </div>
        {addon && (
          <Controller
            control={control}
            name="parking.enabled"
            render={({ field }) => <Switch id="parking_enabled" checked={field.value} onCheckedChange={field.onChange} className="relative z-10" />}
          />
        )}
      </div>

      {open && (
        <div className="space-y-5 border-t p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2">
          <p className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 p-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            {parkingNotice(capacity)}
          </p>

          {addon ? (
            <Controller
              control={control}
              name="parking.count"
              render={({ field }) => {
                const n = Number(field.value)
                const valid = Number.isInteger(n) && n > 0
                const set = (v: number) => field.onChange(String(v))
                return (
                  <div className="space-y-2">
                    <label htmlFor="parking_count" className="text-sm font-medium">
                      Número de plazas
                    </label>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" className="size-11 shrink-0" aria-label="Quitar una plaza" disabled={!valid || n <= 1} onClick={() => set(n - 1)}>
                          <Minus aria-hidden="true" />
                        </Button>
                        <Input
                          id="parking_count"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={3}
                          aria-invalid={!!parkingErrors?.count}
                          aria-describedby={parkingErrors?.count ? "parking_count_error" : undefined}
                          className="h-11 min-w-0 flex-1 text-center text-xl font-semibold tabular-nums sm:w-20 sm:flex-none"
                          value={field.value}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                        />
                        <Button type="button" variant="outline" className="size-11 shrink-0" aria-label="Agregar una plaza" disabled={valid && n >= capacity} onClick={() => set(valid ? n + 1 : 1)}>
                          <Plus aria-hidden="true" />
                        </Button>
                      </div>
                      <PlacesMeter value={valid ? n : 0} capacity={capacity} />
                    </div>
                    {parkingErrors?.count?.message && (
                      <p id="parking_count_error" role="alert" className="text-sm text-danger">
                        {parkingErrors.count.message}
                      </p>
                    )}
                  </div>
                )
              }}
            />
          ) : (
            <div className="space-y-1">
              <PlacesMeter value={units} capacity={capacity} />
              <p className="text-xs text-muted-foreground">Cambiar en el paso anterior (horario).</p>
            </div>
          )}

          <section className="space-y-3" aria-labelledby="vehicles_title">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 id="vehicles_title" className="font-heading font-semibold">
                  Vehículos
                </h4>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Opcional</span>
                <span className="ml-auto text-sm tabular-nums text-muted-foreground">
                  {fields.length} de {max}
                </span>
              </div>
              <Bar value={fields.length} max={max} className="h-1" />
              <p className="text-sm text-muted-foreground">Puedes registrarlos ahora o más adelante.</p>
            </div>

            <VehicleImport
              places={places}
              capacity={capacity}
              vehicleCount={fields.length}
              onApply={(vehicles, newPlaces) => {
                replace(vehicles.map((v) => ({ plate: v.plate, description: v.description ?? "" })))
                if (newPlaces !== null) onPlacesChange(newPlaces)
              }}
              leading={
                <button type="button" className={tile} disabled={full} onClick={() => append({ ...emptyVehicle })}>
                  <span className={cn(iconBadge, "size-10")}>
                    <Plus className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">Agregar manualmente</span>
                    <span className="block text-sm text-muted-foreground">{full ? "Alcanzaste el máximo de plazas" : "Escribe la placa de cada vehículo"}</span>
                  </span>
                </button>
              }
            />

            {listError && <FormAlert message={listError} />}

            {fields.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
                <Car className="size-8 opacity-50" aria-hidden="true" />
                Aún no registras vehículos. Puedes hacerlo ahora o más adelante.
              </div>
            ) : (
              <div>
                <div aria-hidden="true" className="hidden gap-3 px-1 pb-1 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1.5fr)_2.75rem]">
                  <span />
                  <span>Placa</span>
                  <span>Descripción (opcional)</span>
                  <span />
                </div>
                <ul className="divide-y rounded-lg border">
                  {fields.map((field, index) => {
                    const e = parkingErrors?.vehicles?.[index]
                    const plate = register(`parking.vehicles.${index}.plate`)
                    const errId = `vehicle_${index}_plate_error`
                    return (
                      <li key={field.id} className="grid grid-cols-[2rem_minmax(0,1fr)_2.75rem] items-start gap-x-3 gap-y-2 p-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1.5fr)_2.75rem]">
                        <span className="mt-2.5 flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold tabular-nums text-primary" aria-hidden="true">
                          {index + 1}
                        </span>
                        <div className="space-y-1">
                          <label htmlFor={`vehicle_${index}_plate`} className="block text-xs font-medium text-muted-foreground sm:sr-only">
                            Placa
                          </label>
                          <Input
                            id={`vehicle_${index}_plate`}
                            className="h-11 font-mono tracking-wide uppercase placeholder:normal-case"
                            placeholder="ABC-123"
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            maxLength={15}
                            aria-invalid={!!e?.plate}
                            aria-describedby={e?.plate ? errId : undefined}
                            {...plate}
                            onChange={(ev) => {
                              // Mayúsculas al escribir, conservando la posición del cursor.
                              const t = ev.target
                              const [start, end] = [t.selectionStart, t.selectionEnd]
                              t.value = t.value.toUpperCase()
                              t.setSelectionRange(start, end)
                              return plate.onChange(ev)
                            }}
                          />
                          {e?.plate?.message && (
                            <p id={errId} role="alert" className="text-sm text-danger">
                              {e.plate.message}
                            </p>
                          )}
                        </div>
                        <Button type="button" variant="ghost" className="size-11 justify-self-end text-muted-foreground hover:text-danger sm:col-start-4 sm:row-start-1" onClick={() => remove(index)} aria-label={`Quitar vehículo ${index + 1}`}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                        <div className="col-span-2 col-start-2 space-y-1 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                          <label htmlFor={`vehicle_${index}_description`} className="block text-xs font-medium text-muted-foreground sm:sr-only">
                            Descripción (opcional)
                          </label>
                          <Input
                            id={`vehicle_${index}_description`}
                            className="h-11"
                            placeholder="Ej. Camioneta blanca"
                            autoComplete="off"
                            maxLength={MAX_PLATE_DESCRIPTION}
                            aria-invalid={!!e?.description}
                            {...register(`parking.vehicles.${index}.description`)}
                          />
                          {e?.description?.message && (
                            <p role="alert" className="text-sm text-danger">
                              {e.description.message}
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
