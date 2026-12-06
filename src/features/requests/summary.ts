import { isKitchenService, KITCHEN_DINING_INFO, SERVICE_INFO, unitsText } from "@/features/catalog/services"
import type { SpaceOut } from "@/shared/api/types"
import { formatLimaDate, formatLimaRange, toLimaISO } from "@/shared/lib/lima-time"
import type { WizardStepId } from "./errors"
import type { SummaryRow } from "./components/wizard-ui"
import { effectiveService, type WizardData } from "./payload"
import { CHECK_IN_TIME, CHECK_OUT_TIME, normalizePlate, WITH_ATTENDEES } from "./schemas"

export type Applicant = { name: string; email: string; extra?: string }

/** Parte del resumen que se corrige en un paso concreto. */
export type ReviewSection = { title: string; step: WizardStepId; rows: SummaryRow[] }

export function reviewSections(data: WizardData, spaces: SpaceOut[], typeLabel: string, applicant: Applicant): ReviewSection[] {
  const { schedule: s, activity: a } = data
  const service = effectiveService(data)
  if (!service) return []
  const when: SummaryRow[] = []
  const activity: SummaryRow[] = []
  const lodging = service === "HOSPEDAJE"
  const both = isKitchenService(service) && s.kitchen === "AMBOS"
  when.push(["Servicio", both ? KITCHEN_DINING_INFO.label : SERVICE_INFO[service].label])
  if (lodging) {
    when.push(["Ingreso", `${formatLimaDate(s.checkIn)}, ${CHECK_IN_TIME}`], ["Salida", `${formatLimaDate(s.checkOut)}, ${CHECK_OUT_TIME}`], ["Habitaciones", s.units])
  } else {
    when.push([spaces.length > 1 ? "Espacios" : "Espacio", spaces.map((sp) => sp.name).join(" y ") || SERVICE_INFO[service].label], ["Fecha y horario", formatLimaRange(toLimaISO(s.date, s.startTime), toLimaISO(s.date, s.endTime))])
    if (service === "ESTACIONAMIENTO") when.push(["Plazas", s.units])
  }
  activity.push([lodging ? "Actividad vinculada" : "Actividad", a.activity_name], [lodging ? "Motivo" : "Propósito", a.purpose], ["Tipo de actividad", typeLabel])
  if (WITH_ATTENDEES.includes(service)) activity.push(["Asistentes", a.attendees])
  if (service !== "ESTACIONAMIENTO") activity.push([lodging ? "Servidor responsable" : "Responsable", a.responsible_name])
  if (service === "AUDITORIO") activity.push(["Participación externa", a.external_participation ? "Sí" : "No"])
  const parking = service === "AUDITORIO" && a.parking.enabled
  if (parking) activity.push(["Estacionamiento", unitsText(Number(a.parking.count))])
  if ((parking || service === "ESTACIONAMIENTO") && a.parking.vehicles.length > 0) {
    activity.push(["Vehículos", a.parking.vehicles.map((v) => [normalizePlate(v.plate), v.description.trim()].filter(Boolean).join(" · ")).join("; ")])
  }
  if (lodging) activity.push(["Huéspedes", a.guests.map((g) => g.full_name).join(", ")])
  if (a.notes) activity.push(["Observaciones", a.notes])
  const requester: SummaryRow[] = [["Solicitante", `${applicant.name} · ${applicant.email}${applicant.extra ? ` · ${applicant.extra}` : ""}`]]
  return [
    { title: "Servicio y horario", step: "schedule", rows: when },
    { title: "Actividad", step: "activity", rows: activity },
    { title: "Solicitante", step: "requester", rows: requester },
  ]
}
