import type { KitchenChoice } from "@/features/catalog/services"
import type { RequestDetailOut } from "@/shared/api/types"
import { limaDateOf, limaTimeOf } from "@/shared/lib/lima-time"
import type { WizardData } from "./payload"
import { emptyActivity, emptyRequester } from "./schemas"
import { emptySchedule } from "./schedule"

/**
 * Valores del asistente a partir de una solicitud existente (corrección de una OBSERVADA).
 * Los documentos de los huéspedes llegan enmascarados: hay que volver a ingresarlos.
 */
export function wizardDataFromRequest(r: RequestDetailOut): WizardData {
  const lodging = r.service === "HOSPEDAJE"
  const start = new Date(r.start_at)
  const parkingItem = r.service === "AUDITORIO" ? r.items.find((i) => i.space.service === "ESTACIONAMIENTO") : undefined
  const kitchen: KitchenChoice = r.items.some((i) => i.space.service === "COMEDOR") ? (r.items.some((i) => i.space.service === "COCINA") ? "AMBOS" : "COMEDOR") : "COCINA"
  // Las placas anonimizadas (null) no se pueden reenviar.
  const vehicles = r.vehicles.flatMap((v) => (v.plate ? [{ plate: v.plate, description: v.description ?? "" }] : []))
  return {
    service: r.service,
    schedule: {
      ...emptySchedule,
      date: lodging ? "" : limaDateOf(start),
      startTime: lodging ? "" : limaTimeOf(start),
      endTime: lodging ? "" : limaTimeOf(new Date(r.end_at)),
      checkIn: r.check_in_date ?? "",
      checkOut: r.check_out_date ?? "",
      units: String(r.requested_units || 1),
      kitchen,
    },
    activity: {
      ...emptyActivity,
      activity_name: r.activity_name,
      purpose: r.purpose,
      activity_type: r.activity_type?.code ?? "",
      attendees: r.attendees != null ? String(r.attendees) : "",
      responsible_name: r.responsible_name ?? "",
      external_participation: r.external_participation,
      notes: r.notes ?? "",
      guests: r.guests.map((g) => ({
        full_name: g.full_name ?? "",
        doc_type: (g.doc_type as "DNI" | "CE" | "RUC" | "PASAPORTE" | null) ?? "DNI",
        doc_number: "",
        organization: g.organization ?? "",
      })),
      parking: { enabled: !!parkingItem, count: String(parkingItem?.units ?? 1), vehicles },
    },
    requester: { ...emptyRequester, org_unit_id: r.org_unit?.id ?? "" },
    orgUnitId: r.org_unit?.id ?? "",
  }
}
