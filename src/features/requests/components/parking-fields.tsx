import { Plus, Trash2 } from "lucide-react"
import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form"
import { FormAlert, TextField } from "@/features/auth/components/form-fields"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Label } from "@/shared/components/ui/label"
import { VehicleImport } from "./vehicle-import"
import { emptyVehicle, MAX_PLATE_DESCRIPTION, parkingNotice, type ActivityValues } from "../schemas"

type Props = {
  control: Control<ActivityValues>
  register: UseFormRegister<ActivityValues>
  errors: FieldErrors<ActivityValues>
  /** `addon`: opción "Necesito estacionamiento" del auditorio; `solo`: solicitud de estacionamiento (plazas ya elegidas). */
  mode: "addon" | "solo"
  /** Plazas del estacionamiento en total (tope de la cantidad en `addon`). */
  capacity: number
  /** Plazas pedidas en el modo `solo`. */
  units?: number
  /** Sube el número de plazas (tras importar más vehículos que plazas). */
  onPlacesChange: (places: number) => void
}

/** Estacionamiento: número de plazas (solo como adicional) y lista opcional de vehículos (máximo = plazas). */
export function ParkingFields({ control, register, errors, mode, capacity, units = 0, onPlacesChange }: Props) {
  const { fields, append, remove, replace } = useFieldArray({ control, name: "parking.vehicles" })
  const enabled = useWatch({ control, name: "parking.enabled" })
  const count = Number(useWatch({ control, name: "parking.count" }))
  const addon = mode === "addon"
  const max = addon ? (Number.isInteger(count) && count > 0 ? Math.min(count, capacity) : capacity) : units
  const parkingErrors = errors.parking
  const listError = parkingErrors?.vehicles?.root?.message ?? (typeof parkingErrors?.vehicles?.message === "string" ? parkingErrors.vehicles.message : undefined)

  return (
    <div className="space-y-4">
      {addon && (
        <div className="flex items-start gap-3">
          <Controller
            control={control}
            name="parking.enabled"
            render={({ field }) => (
              <Checkbox id="parking_enabled" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-1" />
            )}
          />
          <Label htmlFor="parking_enabled" className="font-normal">
            Necesito estacionamiento
          </Label>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{parkingNotice(capacity)}</p>

      {(!addon || enabled) && (
        <fieldset className="space-y-4">
          <legend className="mb-1 font-semibold">{addon ? "Estacionamiento (mismo horario del auditorio)" : "Vehículos"}</legend>
          {addon && (
            <TextField
              label="Número de plazas"
              type="number"
              inputMode="numeric"
              min={1}
              max={capacity}
              hint={`Entre 1 y ${capacity} plazas.`}
              error={parkingErrors?.count?.message}
              {...register("parking.count")}
            />
          )}
          <p className="text-sm text-muted-foreground">
            Puedes registrar los vehículos ahora o más adelante (opcional). Máximo {max} {max === 1 ? "vehículo" : "vehículos"}.
          </p>
          {listError && <FormAlert message={listError} />}
          {fields.map((field, index) => {
            const e = parkingErrors?.vehicles?.[index]
            return (
              <div key={field.id} className="space-y-3 rounded-md border p-4" role="group" aria-label={`Vehículo ${index + 1}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Vehículo {index + 1}</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} aria-label={`Quitar vehículo ${index + 1}`}>
                    <Trash2 aria-hidden="true" /> Quitar
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="Placa"
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={15}
                    error={e?.plate?.message}
                    {...register(`parking.vehicles.${index}.plate`)}
                  />
                  <TextField
                    label="Descripción"
                    optional
                    autoComplete="off"
                    maxLength={MAX_PLATE_DESCRIPTION}
                    error={e?.description?.message}
                    {...register(`parking.vehicles.${index}.description`)}
                  />
                </div>
              </div>
            )
          })}
          <Button type="button" variant="outline" onClick={() => append({ ...emptyVehicle })} disabled={fields.length >= max}>
            <Plus aria-hidden="true" /> Agregar vehículo
          </Button>
          <VehicleImport
            places={addon ? (Number.isInteger(count) && count > 0 ? count : 0) : units}
            capacity={capacity}
            hasVehicles={fields.length > 0}
            onApply={(vehicles, places) => {
              replace(vehicles.map((v) => ({ plate: v.plate, description: v.description ?? "" })))
              if (places !== null) onPlacesChange(places)
            }}
          />
        </fieldset>
      )}
    </div>
  )
}
