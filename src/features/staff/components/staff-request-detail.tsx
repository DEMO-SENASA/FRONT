import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { SERVICE_INFO, serviceLabel, unitsText } from "@/features/catalog/services"
import { isParking, requestRows } from "@/features/requests/components/request-rows"
import { RequestStatusBadge } from "@/features/requests/components/request-status-badge"
import { RequestTimeline } from "@/features/requests/components/request-timeline"
import { SummaryList, type SummaryRow } from "@/features/requests/components/wizard-ui"
import type { StaffRequestDetailOut } from "@/shared/api/types"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { formatLimaRange } from "@/shared/lib/lima-time"
import { useStaffDetail } from "../hooks"
import { ConflictsPanel } from "./conflicts-panel"
import { NextRequestNotice } from "./next-request-notice"
import { RequestSummary } from "./request-summary"
import { StaffActions } from "./staff-actions"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function requesterRows(r: StaffRequestDetailOut): SummaryRow[] {
  const q = r.requester
  const rows: SummaryRow[] = [["Nombre", q.name ?? "—"], ["Tipo", q.type === "EXTERNO" ? "Externo" : "Interno (SENASA)"]]
  if (q.email) rows.push(["Correo", <span className="break-all" key="e">{q.email}</span>])
  if (q.phone) rows.push(["Teléfono", q.phone])
  const doc = q.doc_number ?? q.doc_number_masked
  if (doc) rows.push(["Documento", `${q.doc_type ?? ""} ${doc}`.trim()])
  if (r.organization_name) rows.push(["Entidad", r.organization_name])
  return rows
}

export function StaffRequestDetail({ id }: { id: string }) {
  const { data: r, isPending, error } = useStaffDetail(id)
  const [done, setDone] = useState<{ id: string; message: string } | null>(null)
  if (isPending) {
    return (
      <div role="status" className="space-y-4">
        <span className="sr-only">Cargando solicitud…</span>
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }
  if (error || !r) return <FormAlert message={errorMessage(error)} />
  const Icon = SERVICE_INFO[r.service].icon
  const reason = r.status === "CANCELADA" ? r.cancel_reason : r.decision_reason

  return (
    // `scroll-mb-24`: al enfocar con el teclado, la barra de acciones fija no tapa el elemento.
    <article className="space-y-6 [&_a]:scroll-mb-24 [&_button]:scroll-mb-24">
      <Link to="/gestion" className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Volver a la bandeja
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Icon aria-hidden="true" className="size-4" />
            {serviceLabel(r.service, r.items)}
          </p>
          <h1 className="break-all font-heading text-2xl font-bold tracking-wide text-primary sm:text-3xl">{r.code}</h1>
        </div>
        <RequestStatusBadge status={r.status} />
      </header>

      {done?.id === r.id && <NextRequestNotice message={done.message} currentId={r.id} />}
      <RequestSummary request={r} />

      {r.anonymized && <p role="note" className="rounded-md border bg-muted p-3 text-sm">Los datos personales de esta solicitud fueron anonimizados.</p>}
      {reason && (
        <p className="text-sm">
          <span className="text-muted-foreground">Motivo registrado: </span>
          {reason}
        </p>
      )}

      {r.assignments.length > 0 && (
        <Section title="Espacio asignado">
          <ul className="divide-y rounded-md border bg-card">
            {r.assignments.map((a, i) => (
              <li key={`${a.space.id}-${i}`} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span className="font-medium">{a.space.name}</span>
                <span className="text-sm text-muted-foreground">{isParking(r, a.space.id) ? unitsText(a.units) : formatLimaRange(a.start_at, a.end_at)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Conflictos">
        <ConflictsPanel request={r} />
      </Section>
      <Section title="Datos de la solicitud">
        <SummaryList rows={requestRows(r)} />
      </Section>
      {r.vehicles.length > 0 && (
        <Section title="Vehículos">
          <ul className="divide-y rounded-md border bg-card">
            {r.vehicles.map((v, i) => (
              <li key={i} className="px-4 py-3">
                <span className="font-medium">{v.plate ?? "Anonimizada"}</span>
                {v.description && <span className="block text-sm text-muted-foreground">{v.description}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}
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
                  {[g.doc_type && (g.doc_number ?? g.doc_number_masked) ? `${g.doc_type} ${g.doc_number ?? g.doc_number_masked}` : null, g.organization].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="Historial">
        <RequestTimeline events={r.events} />
      </Section>

      <StaffActions request={r} onDone={(message) => setDone({ id: r.id, message })} />
    </article>
  )
}
