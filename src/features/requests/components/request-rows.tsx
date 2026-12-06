import { itemText, serviceLabel } from "@/features/catalog/services"
import type { RequestDetailOut } from "@/shared/api/types"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import { CHECK_IN_TIME, CHECK_OUT_TIME } from "../schemas"
import type { SummaryRow } from "./wizard-ui"

function whenRow(r: RequestDetailOut): SummaryRow {
  if (r.service === "HOSPEDAJE" && r.check_in_date && r.check_out_date) {
    return ["Estadía", `${formatLimaDate(r.check_in_date)}, ${CHECK_IN_TIME} → ${formatLimaDate(r.check_out_date)}, ${CHECK_OUT_TIME}`]
  }
  return ["Fecha y horario", formatLimaRange(r.start_at, r.end_at)]
}

export function requestRows(r: RequestDetailOut): SummaryRow[] {
  const rows: SummaryRow[] = [["Servicio", serviceLabel(r.service, r.items)]]
  if (r.service !== "HOSPEDAJE") {
    if (r.items.length > 0) {
      rows.push([
        r.items.length > 1 ? "Espacios" : "Espacio",
        r.items.map((item) => (
          <span className="block" key={item.space.id}>
            {itemText(item)}
          </span>
        )),
      ])
    } else if (r.space) rows.push(["Espacio", r.space.name])
  }
  rows.push(whenRow(r))
  if (r.service === "HOSPEDAJE") rows.push(["Habitaciones pedidas", String(r.requested_units)])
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

/** La asignación es de estacionamiento (se muestran plazas en vez del horario). */
export const isParking = (r: RequestDetailOut, spaceId: string) =>
  r.service === "ESTACIONAMIENTO" || r.items.some((i) => i.space.id === spaceId && i.space.service === "ESTACIONAMIENTO")
