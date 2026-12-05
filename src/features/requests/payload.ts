import type { RequestIn, Service, SpaceOut } from "@/shared/api/types"
import { toLimaISO } from "@/shared/lib/lima-time"
import type { ScheduleValues } from "./schedule"
import type { ActivityValues, RequesterValues } from "./schemas"

export type WizardData = {
  service: Service | null
  schedule: ScheduleValues
  activity: ActivityValues
  requester: RequesterValues
  orgUnitId: string
}

/**
 * Arma el cuerpo de `POST /requests` o `/guest/requests` según el servicio.
 * En un reenvío (`resubmit`) el invitado no vuelve a enviar sus datos de contacto ni el consentimiento.
 */
export function buildPayload(data: WizardData, space: SpaceOut | undefined, mode: "internal" | "guest", resubmit = false): RequestIn {
  const { schedule: s, activity: a, requester: r } = data
  const orgUnit = mode === "guest" ? r.org_unit_id : data.orgUnitId
  const common = {
    activity_name: a.activity_name.trim(),
    purpose: a.purpose.trim(),
    activity_type: a.activity_type,
    notes: a.notes.trim() || null,
    org_unit_id: orgUnit || null,
    ...(mode === "guest" && !resubmit
      ? {
          requester: {
            full_name: r.full_name.trim(),
            phone: r.phone.trim(),
            doc_type: r.doc_type,
            doc_number: r.doc_number.trim(),
            organization_name: r.organization_name.trim(),
          },
          privacy_consent: true as const,
        }
      : {}),
  }
  const hours = { space_id: space?.id ?? null, start_at: toLimaISO(s.date, s.startTime), end_at: toLimaISO(s.date, s.endTime) }
  switch (data.service) {
    case "AUDITORIO":
      return { ...common, ...hours, service: "AUDITORIO", attendees: Number(a.attendees), responsible_name: a.responsible_name.trim(), external_participation: a.external_participation }
    case "COCINA":
    case "COMEDOR":
      return { ...common, ...hours, service: data.service, attendees: Number(a.attendees), responsible_name: a.responsible_name.trim() }
    case "HOSPEDAJE":
      return {
        ...common,
        service: "HOSPEDAJE",
        check_in_date: s.checkIn,
        check_out_date: s.checkOut,
        responsible_name: a.responsible_name.trim(),
        rooms: Number(s.units),
        guests: a.guests.map((g) => ({ ...g, full_name: g.full_name.trim(), doc_number: g.doc_number.trim(), organization: g.organization.trim() || null })),
      }
    default:
      return { ...common, ...hours, service: "ESTACIONAMIENTO", spaces_count: Number(s.units) }
  }
}
