import { Inbox, Plus } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { RequestList } from "@/features/requests/components/request-list"
import { useMyRequests } from "@/features/requests/hooks"
import { STATUS_INFO, STATUSES } from "@/features/requests/status"
import type { RequestStatus } from "@/shared/api/types"
import { PageHeader } from "@/pages/page-header"
import { EmptyState } from "@/shared/components/empty-state"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

export function MyRequestsPage() {
  const [status, setStatus] = useState<RequestStatus | "">("")
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useMyRequests({ status, page })

  const choose = (next: RequestStatus | "") => {
    setStatus(next)
    setPage(1)
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Mis solicitudes" description="Consulta el estado de tus solicitudes y corrige las que tengan observaciones." />
        <Button asChild>
          <Link to="/app/nueva">
            <Plus aria-hidden="true" /> Nueva solicitud
          </Link>
        </Button>
      </div>
      <div className="max-w-3xl space-y-4">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {(["", ...STATUSES] as const).map((value) => (
            <button
              key={value || "todas"}
              type="button"
              aria-pressed={status === value}
              onClick={() => choose(value)}
              className={cn(
                "min-h-11 rounded-full border px-4 py-1 text-sm transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                status === value ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
              )}
            >
              {value ? STATUS_INFO[value].label : "Todas"}
            </button>
          ))}
        </div>
        <RequestList
          page={page}
          onPage={setPage}
          data={data}
          loading={isLoading}
          error={error}
          detailPath={(r) => `/app/solicitudes/${r.id}`}
          empty={
            <EmptyState
              icon={Inbox}
              title={status ? `No tienes solicitudes con estado "${STATUS_INFO[status].label}".` : "Aún no tienes solicitudes."}
              description={status ? "Prueba con otro estado o revisa todas tus solicitudes." : "Solicita un espacio y aquí podrás seguir su estado y corregirla si te lo piden."}
              action={
                status ? (
                  <Button type="button" variant="outline" onClick={() => choose("")}>
                    Ver todas
                  </Button>
                ) : (
                  <Button asChild>
                    <Link to="/app/nueva">Nueva solicitud</Link>
                  </Button>
                )
              }
            />
          }
        />
      </div>
    </>
  )
}
