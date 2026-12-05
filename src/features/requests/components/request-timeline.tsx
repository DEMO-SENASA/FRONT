import type { RequestDetailOut } from "@/shared/api/types"
import { formatLimaDateTime } from "@/shared/lib/lima-time"

const ACTION_LABELS: Record<string, string> = {
  CREATED: "Solicitud registrada",
  REVIEW_STARTED: "Revisión iniciada",
  OBSERVED: "Observada",
  RESUBMITTED: "Reenviada con correcciones",
  FORWARDED: "Derivada a DELYC",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
  CANCELLED: "Cancelada",
  RESCHEDULED: "Reprogramada",
  ASSIGNED: "Espacio asignado",
  ANONYMIZED: "Datos personales anonimizados",
}

/** Historial de la solicitud, del evento más antiguo al más reciente. */
export function RequestTimeline({ events }: { events: RequestDetailOut["events"] }) {
  const ordered = [...events].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  if (!ordered.length) return <p className="text-sm text-muted-foreground">Aún no hay movimientos.</p>
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {ordered.map((event, i) => (
        <li key={`${event.created_at}-${i}`} className="relative">
          <span aria-hidden="true" className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full border-2 border-background bg-primary" />
          <p className="font-medium">{ACTION_LABELS[event.action] ?? event.action}</p>
          <p className="text-sm text-muted-foreground">
            <time dateTime={event.created_at}>{formatLimaDateTime(event.created_at)}</time> · {event.actor_label}
          </p>
          {event.reason && <p className="mt-1 text-sm">{event.reason}</p>}
        </li>
      ))}
    </ol>
  )
}
