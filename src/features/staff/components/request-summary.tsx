import type { ReactNode } from "react"
import { serviceLabel, unitsText } from "@/features/catalog/services"
import { IN_PROGRESS } from "@/features/requests/status"
import type { StaffRequestDetailOut } from "@/shared/api/types"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"

function spacesText(r: StaffRequestDetailOut): string {
  if (r.service === "HOSPEDAJE") return `${r.requested_units} ${r.requested_units === 1 ? "habitación" : "habitaciones"}`
  if (r.service === "ESTACIONAMIENTO") return unitsText(r.requested_units)
  const names = r.items.length > 0 ? r.items.map((i) => i.space.name) : r.space ? [r.space.name] : []
  return names.join(" + ") || "—"
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm font-medium">{children}</dd>
    </div>
  )
}

/** Lo esencial de la solicitud de un vistazo: qué, dónde, cuándo, cuántos, quién y plazo. */
export function RequestSummary({ request: r }: { request: StaffRequestDetailOut }) {
  const when = r.check_in_date && r.check_out_date ? `${formatLimaDate(r.check_in_date)} → ${formatLimaDate(r.check_out_date)}` : formatLimaRange(r.start_at, r.end_at)
  const kind = r.requester.type === "EXTERNO" ? "externo" : "interno"
  return (
    <section aria-label="Resumen" className="rounded-lg border bg-card p-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label="Servicio">{serviceLabel(r.service, r.items)}</Fact>
        <Fact label={r.service === "HOSPEDAJE" ? "Habitaciones" : r.service === "ESTACIONAMIENTO" ? "Plazas" : "Espacios"}>{spacesText(r)}</Fact>
        <Fact label="Fecha y hora">{when}</Fact>
        <Fact label="Asistentes">{r.attendees ?? "—"}</Fact>
        <Fact label="Solicitante">
          {r.requester.name ?? "—"} <span className="font-normal text-muted-foreground">({kind})</span>
        </Fact>
        {IN_PROGRESS.includes(r.status) && r.response_due_at && <Fact label="Responder antes de">{formatLimaDateTime(r.response_due_at)}</Fact>}
      </dl>
    </section>
  )
}
