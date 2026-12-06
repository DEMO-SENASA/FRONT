import { CircleCheck } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link } from "react-router"
import { hasRole, useMe } from "@/features/auth/hooks"
import { Button } from "@/shared/components/ui/button"
import { emptyFilters, mineStatuses } from "../filters"
import { useInbox } from "../hooks"

/** Aviso de éxito tras resolver una solicitud, con acceso a la siguiente que le toca al usuario (la más urgente por plazo). */
export function NextRequestNotice({ message, currentId }: { message: string; currentId: string }) {
  const { data: me } = useMe()
  const statuses = mineStatuses({ revisor: hasRole(me, "REVISOR"), aprobador: hasRole(me, "APROBADOR"), admin: hasRole(me, "ADMIN") })
  const { data, isFetching } = useInbox({ ...emptyFilters, statuses, sort: "due" })
  const ref = useRef<HTMLDivElement>(null)
  // El botón que abrió el diálogo ya no existe: el foco pasa al aviso.
  useEffect(() => ref.current?.focus(), [])
  const next = isFetching ? undefined : data?.items.find((r) => r.id !== currentId)

  return (
    <div ref={ref} tabIndex={-1} role="status" className="space-y-3 rounded-md border border-success/40 bg-success-soft p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <p className="flex items-center gap-2 font-medium">
        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
        {message}
      </p>
      {isFetching ? (
        <p className="text-sm text-muted-foreground">Buscando la siguiente solicitud…</p>
      ) : (
        !next && <p className="text-sm">No te quedan solicitudes por atender.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {next && (
          <Button asChild className="min-h-11">
            <Link to={`/gestion/solicitudes/${next.id}`}>Siguiente solicitud que te toca ({next.code}) →</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="min-h-11">
          <Link to="/gestion">Volver a la bandeja</Link>
        </Button>
      </div>
    </div>
  )
}
