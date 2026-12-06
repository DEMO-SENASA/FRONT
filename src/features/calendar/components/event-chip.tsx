import { Ban, CircleCheck, Clock, type LucideIcon } from "lucide-react"
import { Link } from "react-router"
import { formatLimaRange } from "@/shared/lib/lima-time"
import { cn } from "@/shared/lib/utils"
import { eventTimesOn, KIND_LABEL, type CalEvent } from "../layout"

const KIND_CLASS: Record<CalEvent["kind"], string> = {
  assignment: "border-success/50 bg-success-soft text-foreground",
  // Borde punteado: aún no es una reserva confirmada.
  pending: "border-dashed border-warning bg-warning-soft text-foreground",
  block: "border-danger/50 bg-danger-soft text-foreground",
}

// El icono refuerza el color: el tipo no se comunica solo con él.
const KIND_ICON: Record<CalEvent["kind"], LucideIcon> = { assignment: CircleCheck, pending: Clock, block: Ban }

const base = "flex w-full min-w-0 items-start gap-1 rounded border px-1.5 py-0.5 text-left text-xs leading-tight"

/** Reserva o bloqueo en un día de Lima: las solicitudes enlazan a su detalle; los bloqueos son solo informativos. */
export function EventChip({ event, day, showSpace = false }: { event: CalEvent; day: string; showSpace?: boolean }) {
  const name = event.code ?? "Bloqueo"
  const Icon = KIND_ICON[event.kind]
  const times = eventTimesOn(event, day)
  const text = (
    <>
      <Icon aria-hidden="true" className="mt-px size-3 shrink-0" />
      <span className="min-w-0">
        <span className="font-semibold">{times}</span>{" "}
        <span className="break-words">{showSpace ? `${event.spaceLabel} · ${name}` : name}</span>
      </span>
    </>
  )
  // Texto completo (período real incluido) para título y lectores de pantalla.
  const full = `${KIND_LABEL[event.kind]}: ${name}, ${event.spaceLabel}, ${formatLimaRange(event.start, event.end)}. ${event.title}`
  if (!event.requestId) {
    return (
      <span className={cn(base, KIND_CLASS[event.kind])} title={full} aria-label={full} role="note">
        {text}
      </span>
    )
  }
  return (
    <Link
      to={`/gestion/solicitudes/${event.requestId}`}
      title={full}
      aria-label={full}
      className={cn(base, KIND_CLASS[event.kind], "outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring")}
    >
      {text}
    </Link>
  )
}
