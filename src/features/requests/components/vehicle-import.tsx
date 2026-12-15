import { CheckCircle2, Download, FileSpreadsheet, Loader2, TriangleAlert } from "lucide-react"
import { useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react"
import type { VehicleRow } from "@/shared/api/types"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog"
import { cn } from "@/shared/lib/utils"
import { checkImportFile, MAX_IMPORT_ROWS, TEMPLATE_URL, useImportVehicles } from "../vehicle-import"

type Props = {
  /** Plazas pedidas hoy (0 si aún no hay un número válido). */
  places: number
  /** Plazas del estacionamiento en total: tope al ajustar. */
  capacity: number
  /** Vehículos ya registrados (para pedir confirmación antes de reemplazar). */
  vehicleCount: number
  /** Reemplaza la lista; `places` solo viene si hay que subir el número de plazas. */
  onApply: (vehicles: VehicleRow[], places: number | null) => void
  /** Tile que va antes del de importación (carga manual), para compartir la misma rejilla. */
  leading?: ReactNode
}

type Pending = { vehicles: VehicleRow[]; places: number | null }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Zona de importación de vehículos desde Excel (arrastrar o seleccionar) con resultados y confirmación de reemplazo. */
export function VehicleImport({ places, capacity, vehicleCount, onApply, leading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const importer = useImportVehicles()
  const [error, setError] = useState<string | null>(null)
  const [rowErrors, setRowErrors] = useState<{ row: number; message: string }[]>([])
  const [info, setInfo] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)

  function reset() {
    setError(null)
    setRowErrors([])
    setInfo([])
  }

  function apply({ vehicles, places: newPlaces }: Pending) {
    onApply(vehicles, newPlaces)
    setInfo([`Se importaron ${plural(vehicles.length, "vehículo", "vehículos")}.`, ...(newPlaces !== null ? [`Se ajustó el número de plazas a ${newPlaces}.`] : [])])
  }

  function process(file: File | undefined) {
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
        const next = { vehicles, places: vehicles.length > places ? vehicles.length : null }
        if (vehicleCount > 0) return setPending(next)
        apply(next)
      },
    })
  }

  function onInput(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = "" // permite reimportar el mismo archivo
    process(file)
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    if (!importer.isPending) process(e.dataTransfer.files[0])
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      inputRef.current?.click()
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {leading}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex flex-col rounded-lg border-2 border-dashed bg-card transition-colors motion-reduce:transition-none",
            dragging ? "border-primary bg-primary/10" : "border-input hover:border-primary/60",
          )}
        >
          <div
            role="button"
            tabIndex={0}
            aria-disabled={importer.isPending}
            onClick={() => !importer.isPending && inputRef.current?.click()}
            onKeyDown={onKey}
            className="flex min-h-11 flex-1 cursor-pointer items-start gap-3 rounded-t-md p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              {importer.isPending ? <Loader2 className="size-5 motion-safe:animate-spin" aria-hidden="true" /> : <FileSpreadsheet className="size-5" aria-hidden="true" />}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{importer.isPending ? "Importando…" : "Importar desde Excel"}</span>
              <span className="block text-sm">Arrastra tu archivo .xlsx o selecciónalo</span>
              <span className="block text-xs text-muted-foreground">Máx. 256 KB · hasta {MAX_IMPORT_ROWS} filas</span>
            </span>
          </div>
          <a
            href={TEMPLATE_URL}
            download="plantilla-vehiculos.xlsx"
            className="mx-4 mb-3 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-8"
          >
            <Download className="size-4" aria-hidden="true" /> Descargar plantilla
          </a>
          <input ref={inputRef} type="file" accept=".xlsx" className="hidden" aria-label="Archivo de vehículos (.xlsx)" onChange={(e) => onInput(e.currentTarget)} />
        </div>
      </div>

      <div aria-live="polite" className="space-y-2 text-sm">
        {error && (
          <p className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger-soft p-3 text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
        {info.length > 0 && (
          <div className="flex items-start gap-2 rounded-md border border-success/40 bg-success-soft p-3 text-success">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              {info.map((m, i) => (
                <p key={m} className={i === 0 ? "font-medium" : undefined}>
                  {m}
                </p>
              ))}
            </div>
          </div>
        )}
        {rowErrors.length > 0 && (
          <details className="rounded-md border border-warning/40 bg-warning-soft p-3 text-warning">
            <summary className="flex min-h-6 cursor-pointer items-center gap-2 font-medium">
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {rowErrors.length === 1 ? "1 fila no se importó" : `${rowErrors.length} filas no se importaron`} · Ver detalle
            </summary>
            <ul className="mt-2 list-disc pl-6">
              {rowErrors.map((e) => (
                <li key={`${e.row}-${e.message}`}>
                  Fila {e.row}: {e.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Reemplazar {vehicleCount === 1 ? "el vehículo registrado" : `los ${vehicleCount} vehículos registrados`}?</AlertDialogTitle>
            <AlertDialogDescription>La lista actual se sustituirá por los {pending?.vehicles.length} vehículos del archivo.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRowErrors([])}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending) apply(pending)
              }}
            >
              Reemplazar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
