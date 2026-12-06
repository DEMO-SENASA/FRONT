import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Trash2 } from "lucide-react"
import { useMemo } from "react"
import { Controller, useFieldArray, useForm } from "react-hook-form"
import { FormAlert, SelectField, TextAreaField, TextField } from "@/features/auth/components/form-fields"
import { useActivityTypes } from "@/features/catalog/hooks"
import type { Service } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Label } from "@/shared/components/ui/label"
import { activitySchema, emptyGuest, GUEST_DOC_TYPES, WITH_ATTENDEES, type ActivityValues } from "../schemas"
import { ParkingFields } from "./parking-fields"
import { StepActions } from "./wizard-ui"

type Props = {
  service: Service
  /** Capacidad de asistentes (la menor si hay varios espacios) y, si son varios, el nombre del que limita. */
  capacity: number | null
  capacityLabel?: string
  /** Habitaciones (hospedaje) o plazas (estacionamiento solo) pedidas en el paso anterior. */
  rooms: number
  parkingCapacity: number
  value: ActivityValues
  serverError?: string | null
  onBack: () => void
  onNext: (values: ActivityValues) => void
  /** Cambia las plazas pedidas del estacionamiento solo (paso del horario). */
  onUnitsChange: (units: number) => void
}

export function StepActivity({ service, capacity, capacityLabel, rooms, parkingCapacity, value, serverError, onBack, onNext, onUnitsChange }: Props) {
  const lodging = service === "HOSPEDAJE"
  const types = useActivityTypes(service)
  const schema = useMemo(
    () => activitySchema(service, WITH_ATTENDEES.includes(service) ? capacity : null, rooms, { parkingCapacity, parkingUnits: rooms, capacityLabel }),
    [service, capacity, capacityLabel, rooms, parkingCapacity],
  )
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ActivityValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...value, guests: lodging && value.guests.length === 0 ? [{ ...emptyGuest }] : value.guests },
  })
  const { fields, append, remove } = useFieldArray({ control, name: "guests" })

  const nameLabel = lodging ? "Actividad vinculada" : "Nombre de la actividad"
  const purposeLabel = lodging ? "Motivo del hospedaje" : "Propósito"

  return (
    <form onSubmit={handleSubmit(onNext)} noValidate className="space-y-5">
      <FormAlert message={serverError} />
      <TextField label={nameLabel} error={errors.activity_name?.message} {...register("activity_name")} />
      <TextAreaField label={purposeLabel} error={errors.purpose?.message} {...register("purpose")} />
      <SelectField label="Tipo de actividad" error={errors.activity_type?.message ?? (types.isError ? "No se pudo cargar el catálogo." : undefined)} {...register("activity_type")}>
        <option value="">Selecciona</option>
        {types.data?.map((t) => (
          <option key={t.code} value={t.code}>{t.label}</option>
        ))}
      </SelectField>

      {WITH_ATTENDEES.includes(service) && (
        <TextField
          label="Número de asistentes"
          type="number"
          inputMode="numeric"
          min={1}
          max={capacity ?? undefined}
          hint={capacity ? `Capacidad máxima: ${capacity} personas${capacityLabel ? ` (${capacityLabel})` : ""}.` : undefined}
          error={errors.attendees?.message}
          {...register("attendees")}
        />
      )}
      {service !== "ESTACIONAMIENTO" && (
        <TextField
          label={lodging ? "Servidor responsable" : "Responsable de la actividad"}
          autoComplete="off"
          error={errors.responsible_name?.message}
          {...register("responsible_name")}
        />
      )}
      {service === "AUDITORIO" && (
        <div className="flex items-start gap-3">
          <Controller
            control={control}
            name="external_participation"
            render={({ field }) => (
              <Checkbox id="external_participation" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-1" />
            )}
          />
          <Label htmlFor="external_participation" className="font-normal">
            Habrá participación de personas externas a SENASA
          </Label>
        </div>
      )}

      {service === "AUDITORIO" && <ParkingFields control={control} register={register} errors={errors} mode="addon" capacity={parkingCapacity} onPlacesChange={(n) => setValue("parking.count", String(n))} />}
      {service === "ESTACIONAMIENTO" && <ParkingFields control={control} register={register} errors={errors} mode="solo" capacity={parkingCapacity} units={rooms} onPlacesChange={onUnitsChange} />}

      {lodging && (
        <fieldset className="space-y-4">
          <legend className="mb-1 font-semibold">Huéspedes</legend>
          <p className="text-sm text-muted-foreground">Habitaciones pedidas: {rooms}. Registra al menos esa cantidad de huéspedes.</p>
          {typeof errors.guests?.message === "string" && <FormAlert message={errors.guests.message} />}
          {errors.guests?.root?.message && <FormAlert message={errors.guests.root.message} />}
          {fields.map((field, index) => {
            const e = errors.guests?.[index]
            return (
              <div key={field.id} className="space-y-3 rounded-md border p-4" role="group" aria-label={`Huésped ${index + 1}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Huésped {index + 1}</h3>
                  {fields.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} aria-label={`Quitar huésped ${index + 1}`}>
                      <Trash2 aria-hidden="true" /> Quitar
                    </Button>
                  )}
                </div>
                <TextField label="Nombre completo" error={e?.full_name?.message} {...register(`guests.${index}.full_name`)} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField label="Tipo de documento" {...register(`guests.${index}.doc_type`)}>
                    {GUEST_DOC_TYPES.map((d) => (
                      <option key={d} value={d}>{d === "PASAPORTE" ? "Pasaporte" : d}</option>
                    ))}
                  </SelectField>
                  <TextField label="Número de documento" error={e?.doc_number?.message} {...register(`guests.${index}.doc_number`)} />
                </div>
                <TextField label="Entidad" optional error={e?.organization?.message} {...register(`guests.${index}.organization`)} />
              </div>
            )
          })}
          <Button type="button" variant="outline" onClick={() => append({ ...emptyGuest })} disabled={fields.length >= 40}>
            <Plus aria-hidden="true" /> Agregar huésped
          </Button>
        </fieldset>
      )}

      <TextAreaField label="Observaciones" optional error={errors.notes?.message} {...register("notes")} />
      <StepActions onBack={onBack} />
    </form>
  )
}
