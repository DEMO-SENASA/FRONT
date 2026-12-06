import { Download, Upload } from "lucide-react"
import { useRef, useState } from "react"
import { Button } from "@/shared/components/ui/button"
import type { VehicleRow } from "@/shared/api/types"
import { checkImportFile, TEMPLATE_URL, useImportVehicles } from "../vehicle-import"

type Props = {
  /** Plazas pedidas hoy (0 si aún no hay un número válido). */
  places: number
  /** Plazas del estacionamiento en total: tope al ajustar. */
  capacity: number
  hasVehicles: boolean
  /** Reemplaza la lista; `places` solo viene si hay que subir el número de plazas. */
  onApply: (vehicles: VehicleRow[], places: number | null) => void
}

/** Descarga de plantilla e importación de vehículos desde un Excel (las filas válidas reemplazan la lista). */
export function VehicleImport({ places, capacity, hasVehicles, onApply }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const importer = useImportVehicles()
  const [error, setError] = useState<string | null>(null)
  const [rowErrors, setRowErrors] = useState<{ row: number; message: string }[]>([])
  const [info, setInfo] = useState<string[]>([])

  function reset() {
    setError(null)
    setRowErrors([])
    setInfo([])
  }

  function onFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = "" // permite reimportar el mismo archivo
    reset()
    if (!file) return
    const invalid = checkImportFile(file)
    if (invalid) return setError(invalid)
    importer.mutate(file, {
      onError: (e) => setError(e.message),
      onSuccess: ({ vehicles, errors }) => {
        setRowErrors(errors)
        if (!vehicles.length) return setError("No se encontraron vehículos válidos en el archivo.")
        if (vehicles.length > capacity) return setError(`El archivo tiene ${vehicles.length} vehículos y el estacionamiento solo tiene ${capacity} plazas.`)
        if (hasVehicles && !window.confirm("Se reemplazará la lista de vehículos actual. ¿Continuar?")) return
        const adjust = vehicles.length > places
        onApply(vehicles, adjust ? vehicles.length : null)
        setInfo([`Se importaron ${vehicles.length} ${vehicles.length === 1 ? "vehículo" : "vehículos"}.`, ...(adjust ? [`Se ajustó el número de plazas a ${vehicles.length}.`] : [])])
      },
    })
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={TEMPLATE_URL} download="plantilla-vehiculos.xlsx">
            <Download aria-hidden="true" /> Descargar plantilla
          </a>
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={importer.isPending} onClick={() => inputRef.current?.click()}>
          <Upload aria-hidden="true" /> {importer.isPending ? "Importando…" : "Importar desde Excel"}
        </Button>
        <input ref={inputRef} type="file" accept=".xlsx" className="hidden" aria-label="Archivo de vehículos (.xlsx)" onChange={(e) => onFile(e.currentTarget)} />
      </div>
      <div aria-live="polite" className="space-y-1 text-sm">
        {error && <p className="text-danger">{error}</p>}
        {info.map((m) => (
          <p key={m}>{m}</p>
        ))}
        {rowErrors.length > 0 && (
          <div>
            <p className="font-medium text-danger">Algunas filas no se importaron:</p>
            <ul className="list-disc pl-5 text-danger">
              {rowErrors.map((e) => (
                <li key={`${e.row}-${e.message}`}>
                  Fila {e.row}: {e.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
