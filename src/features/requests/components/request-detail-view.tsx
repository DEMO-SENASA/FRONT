import { AlertTriangle, Info } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { SERVICE_INFO } from "@/features/catalog/services"
import type { RequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import type { RequestScope } from "../api"
import { CHECK_IN_TIME, CHECK_OUT_TIME } from "../schemas"
import { IN_PROGRESS, STATUS_INFO } from "../status"
import { CancelRequestDialog } from "./cancel-request-dialog"
import { RequestStatusBadge } from "./request-status-badge"
import { RequestTimeline } from "./request-timeline"
import { SummaryList, type SummaryRow } from "./wizard-ui"

type Props = {
  request: RequestDetailOut
  scope: RequestScope
  /** Ruta de la pantalla de corrección; `null` si desde aquí no se puede corregir (enlace sin sesión). */
  correctPath: string | null
}

function whenRow(r: RequestDetailOut): SummaryRow {
  if (r.service === "HOSPEDAJE" && r.check_in_date && r.check_out_date) {
    return ["Estadía", `${formatLimaDate(r.check_in_date)}, ${CHECK_IN_TIME} → ${formatLimaDate(r.check_out_date)}, ${CHECK_OUT_TIME}`]
  }
  return ["Fecha y horario", formatLimaRange(r.start_at, r.end_at)]
}

function requestRows(r: RequestDetailOut): SummaryRow[] {
  const rows: SummaryRow[] = [["Servicio", SERVICE_INFO[r.service].label]]
  if (r.space && r.service !== "HOSPEDAJE") rows.push(["Espacio", r.space.name])
  rows.push(whenRow(r))
  if (r.service === "HOSPEDAJE") rows.push(["Habitaciones pedidas", String(r.requested_units)])
  if (r.service === "ESTACIONAMIENTO") rows.push(["Plazas pedidas", String(r.requested_units)])
  rows.push(["Actividad", r.activity_name], ["Propósito", r.purpose])
  if (r.activity_type) rows.push(["Tipo de actividad", r.activity_type.label])
  if (r.attendees != null) rows.push(["Asistentes", String(r.attendees)])
  if (r.responsible_name) rows.push(["Responsable", r.responsible_name])
  if (r.service === "AUDITORIO") rows.push(["Participación externa", r.external_participation ? "Sí" : "No"])
  if (r.org_unit) rows.push(["Unidad orgánica", r.org_unit.name])
  if (r.notes) rows.push(["Observaciones", r.notes])
  rows.push(["Registrada", formatLimaDateTime(r.submitted_at)])
  return rows
}

function requesterRows(r: RequestDetailOut): SummaryRow[] {
  const q = r.requester
  const rows: SummaryRow[] = [["Nombre", q.name ?? "—"]]
  if (q.email) rows.push(["Correo", <span className="break-all" key="e">{q.email}</span>])
  if (q.phone) rows.push(["Teléfono", q.phone])
  if (q.doc_number_masked) rows.push(["Documento", `${q.doc_type ?? ""} ${q.doc_number_masked}`.trim()])
  if (r.organization_name) rows.push(["Entidad", r.organization_name])
  return rows
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** Detalle de una solicitud para quien la hizo: estado, qué sigue, datos, asignación e historial. */
export function RequestDetailView({ request: r, scope, correctPath }: Props) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const info = STATUS_INFO[r.status]
  const canCancel = r.can_cancel && !r.anonymized
  const canCorrect = r.can_resubmit && !r.anonymized
  const reason = r.status === "OBSERVADA" ? r.decision_reason : r.status === "CANCELADA" ? r.cancel_reason : r.decision_reason
  const showDue = IN_PROGRESS.includes(r.status) && r.response_due_at
  const Icon = SERVICE_INFO[r.service].icon

  return (
    <article className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Icon aria-hidden="true" className="size-4" />
            {SERVICE_INFO[r.service].label}
          </p>
          <h1 className="break-all font-heading text-2xl font-bold tracking-wide text-primary sm:text-3xl">{r.code}</h1>
        </div>
        <RequestStatusBadge status={r.status} />
      </header>

      {r.anonymized && (
        <div role="note" className="flex gap-3 rounded-md border border-border bg-muted p-4 text-sm">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>Los datos personales de esta solicitud fueron anonimizados y ya no admite cambios.</p>
        </div>
      )}

      {r.status === "OBSERVADA" && !r.anonymized && (
        <div role="alert" className="space-y-3 rounded-md border border-warning/40 bg-warning-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-warning">
            <AlertTriangle aria-hidden="true" className="size-4" />
            Tu solicitud tiene una observación
          </p>
          {r.decision_reason && <p>{r.decision_reason}</p>}
          {canCorrect &&
            (correctPath ? (
              <Button asChild>
                <Link to={correctPath}>Corregir solicitud</Link>
              </Button>
            ) : (
              <p className="text-sm">
                Para corregirla, <Link to="/consultar" className="font-medium underline underline-offset-4">verifica tu correo</Link>.
              </p>
            ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            <h2>Qué sigue</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>{info.help}</p>
          {showDue && (
            <p className="text-sm text-muted-foreground">
              Responder antes de: <strong className="text-foreground">{formatLimaDateTime(r.response_due_at!)}</strong>
            </p>
          )}
          {(r.status === "RECHAZADA" || r.status === "CANCELADA") && reason && (
            <p className="text-sm">
              <span className="text-muted-foreground">Motivo: </span>
              {reason}
            </p>
          )}
        </CardContent>
      </Card>

      {r.status === "APROBADA" && r.assignments.length > 0 && (
        <Section title="Espacio asignado">
          <ul className="divide-y rounded-md border bg-card">
            {r.assignments.map((a, i) => (
              <li key={`${a.space.id}-${i}`} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span className="font-medium">{a.space.name}</span>
                <span className="text-sm text-muted-foreground">
                  {r.service === "ESTACIONAMIENTO" ? `${a.units} ${a.units === 1 ? "plaza" : "plazas"}` : formatLimaRange(a.start_at, a.end_at)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Datos de la solicitud">
        <SummaryList rows={requestRows(r)} />
      </Section>
      <Section title="Solicitante">
        <SummaryList rows={requesterRows(r)} />
      </Section>

      {r.guests.length > 0 && (
        <Section title="Huéspedes">
          <ul className="divide-y rounded-md border bg-card">
            {r.guests.map((g, i) => (
              <li key={i} className="px-4 py-3">
                <span className="font-medium">{g.full_name ?? "—"}</span>
                <span className="block text-sm text-muted-foreground">
                  {[g.doc_type && g.doc_number_masked ? `${g.doc_type} ${g.doc_number_masked}` : null, g.organization].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Historial">
        <RequestTimeline events={r.events} />
      </Section>

      {canCancel && (
        <>
          <div className="border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setCancelOpen(true)}>
              Cancelar solicitud
            </Button>
          </div>
          <CancelRequestDialog scope={scope} code={r.code} status={r.status} open={cancelOpen} onOpenChange={setCancelOpen} />
        </>
      )}
    </article>
  )
}
