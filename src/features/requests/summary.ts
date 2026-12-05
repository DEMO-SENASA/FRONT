import { SERVICE_INFO } from "@/features/catalog/services"
import type { SpaceOut } from "@/shared/api/types"
import { formatLimaDate, formatLimaRange, toLimaISO } from "@/shared/lib/lima-time"
import type { SummaryRow } from "./components/wizard-ui"
import type { WizardData } from "./payload"
import { CHECK_IN_TIME, CHECK_OUT_TIME, WITH_ATTENDEES } from "./schemas"

export type Applicant = { name: string; email: string; extra?: string }

export function reviewRows(data: WizardData, space: SpaceOut | undefined, typeLabel: string, applicant: Applicant): SummaryRow[] {
  const { service, schedule: s, activity: a } = data
  if (!service) return []
  const lodging = service === "HOSPEDAJE"
  const rows: SummaryRow[] = [["Servicio", SERVICE_INFO[service].label]]
  if (lodging) {
    rows.push(["Ingreso", `${formatLimaDate(s.checkIn)}, ${CHECK_IN_TIME}`], ["Salida", `${formatLimaDate(s.checkOut)}, ${CHECK_OUT_TIME}`], ["Habitaciones", s.units])
  } else {
    rows.push(["Espacio", space?.name ?? SERVICE_INFO[service].label], ["Fecha y horario", formatLimaRange(toLimaISO(s.date, s.startTime), toLimaISO(s.date, s.endTime))])
    if (service === "ESTACIONAMIENTO") rows.push(["Plazas", s.units])
  }
  rows.push([lodging ? "Actividad vinculada" : "Actividad", a.activity_name], [lodging ? "Motivo" : "Propósito", a.purpose], ["Tipo de actividad", typeLabel])
  if (WITH_ATTENDEES.includes(service)) rows.push(["Asistentes", a.attendees])
  if (service !== "ESTACIONAMIENTO") rows.push([lodging ? "Servidor responsable" : "Responsable", a.responsible_name])
  if (service === "AUDITORIO") rows.push(["Participación externa", a.external_participation ? "Sí" : "No"])
  if (lodging) rows.push(["Huéspedes", a.guests.map((g) => g.full_name).join(", ")])
  if (a.notes) rows.push(["Observaciones", a.notes])
  rows.push(["Solicitante", `${applicant.name} · ${applicant.email}${applicant.extra ? ` · ${applicant.extra}` : ""}`])
  return rows
}
