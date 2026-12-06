import type { ReactNode } from "react"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import type { RequestPageOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { PAGE_SIZE } from "../api"
import { RequestCard } from "./request-card"

type Props = {
  page: number
  onPage: (page: number) => void
  data: RequestPageOut | undefined
  loading: boolean
  error: unknown
  detailPath: (item: RequestPageOut["items"][number]) => string
  empty: ReactNode
}

/** Lista paginada de solicitudes con estados de carga, error y vacío. */
export function RequestList({ page, onPage, data, loading, error, detailPath, empty }: Props) {
  if (loading) {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Cargando solicitudes…</span>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-lg" />
        ))}
      </div>
    )
  }
  if (error) return <FormAlert message={errorMessage(error)} />
  if (!data || data.items.length === 0) return <>{empty}</>
  const pages = Math.max(1, Math.ceil(data.total / (data.page_size || PAGE_SIZE)))
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {data.items.map((r) => (
          <RequestCard key={r.id} request={r} to={detailPath(r)} />
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page} de {pages}
          </span>
          <Button type="button" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Siguiente
          </Button>
        </nav>
      )}
    </div>
  )
}
