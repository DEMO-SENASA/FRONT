import { useMutation } from "@tanstack/react-query"
import { apiFetch } from "@/shared/api/client"
import type { VehicleImportOut } from "@/shared/api/types"

export const MAX_IMPORT_BYTES = 256 * 1024
export const MAX_IMPORT_ROWS = 20
export const TEMPLATE_URL = "/api/vehicles/template"

/** Validación previa en el navegador (sin leer el archivo): extensión y tamaño. */
export function checkImportFile(file: { name: string; size: number }): string | null {
  if (!file.name.toLowerCase().endsWith(".xlsx")) return "El archivo debe ser un Excel (.xlsx). Descarga la plantilla y complétala."
  if (file.size > MAX_IMPORT_BYTES) return "El archivo supera el tamaño máximo de 256 KB."
  return null
}

export function useImportVehicles() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append("file", file)
      return apiFetch<VehicleImportOut>("/vehicles/import", { method: "POST", body: form })
    },
  })
}
