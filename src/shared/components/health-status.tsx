import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/shared/api/client"
import type { HealthResponse } from "@/shared/api/types"
import { cn } from "@/shared/lib/utils"

/** Indicador de estado del servicio (consulta GET /api/health). */
export function HealthStatus() {
  const { data, isPending } = useQuery({
    queryKey: ["health"],
    queryFn: () => apiFetch<HealthResponse>("/health"),
    refetchInterval: 60_000,
  })
  const up = data?.status === "ok" && data.database === "ok"
  const label = isPending ? "Verificando servicio…" : up ? "Servicio disponible" : "Servicio no disponible"

  return (
    <p role="status" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn("size-2.5 rounded-full", isPending ? "bg-muted-foreground" : up ? "bg-success" : "bg-danger")}
      />
      {label}
    </p>
  )
}
