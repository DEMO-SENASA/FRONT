import type { RequesterType, RequestStatus, Service } from "@/shared/api/types"
import { STATUSES } from "@/features/requests/status"
import { SERVICES } from "@/features/catalog/services"
import { addDays, toLimaISO } from "@/shared/lib/lima-time"

export const PAGE_SIZE = 20

export type InboxSort = "recent" | "due"

export type InboxFilters = {
  statuses: RequestStatus[]
  service: Service | ""
  spaceId: string
  /** Fechas `YYYY-MM-DD` (Lima). */
  from: string
  to: string
  requesterType: RequesterType | ""
  q: string
  overdue: boolean
  /** `recent` (por defecto, más recientes primero) o `due` (vencidas y por plazo). */
  sort: InboxSort
  page: number
}

export const emptyFilters: InboxFilters = {
  statuses: [],
  service: "",
  spaceId: "",
  from: "",
  to: "",
  requesterType: "",
  q: "",
  overdue: false,
  sort: "recent",
  page: 1,
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Lee los filtros de la URL (valores inválidos se ignoran). */
export function filtersFromParams(params: URLSearchParams): InboxFilters {
  const service = params.get("service") ?? ""
  const type = params.get("requester_type")
  const from = params.get("from") ?? ""
  const to = params.get("to") ?? ""
  const page = Number(params.get("page"))
  return {
    statuses: params.getAll("status").filter((s): s is RequestStatus => STATUSES.includes(s as RequestStatus)),
    service: SERVICES.includes(service as Service) ? (service as Service) : "",
    spaceId: params.get("space_id") ?? "",
    from: DATE.test(from) ? from : "",
    to: DATE.test(to) ? to : "",
    requesterType: type === "INTERNO" || type === "EXTERNO" ? type : "",
    q: params.get("q") ?? "",
    overdue: params.get("overdue") === "true",
    sort: params.get("sort") === "due" ? "due" : "recent",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** Escribe los filtros en una URL, omitiendo los vacíos. */
export function filtersToParams(f: InboxFilters): URLSearchParams {
  const params = new URLSearchParams()
  for (const s of f.statuses) params.append("status", s)
  if (f.service) params.set("service", f.service)
  if (f.spaceId) params.set("space_id", f.spaceId)
  if (f.from) params.set("from", f.from)
  if (f.to) params.set("to", f.to)
  if (f.requesterType) params.set("requester_type", f.requesterType)
  if (f.q.trim()) params.set("q", f.q.trim())
  if (f.overdue) params.set("overdue", "true")
  if (f.sort === "due") params.set("sort", "due")
  if (f.page > 1) params.set("page", String(f.page))
  return params
}

/** Parámetros para la API: las fechas se envían como instantes de Lima (el día `to` entra completo). */
export function filtersToQuery(f: InboxFilters): URLSearchParams {
  const params = filtersToParams(f)
  if (f.from) params.set("from", toLimaISO(f.from, "00:00"))
  if (f.to) params.set("to", toLimaISO(addDays(f.to, 1), "00:00"))
  params.set("page_size", String(PAGE_SIZE))
  return params
}

/** Estados que le corresponden atender al usuario según sus roles (sin duplicados). */
export function mineStatuses(roles: { revisor: boolean; aprobador: boolean; admin?: boolean }): RequestStatus[] {
  const list: RequestStatus[] = []
  if (roles.revisor || roles.admin) list.push("PENDIENTE", "EN_REVISION")
  if (roles.aprobador || roles.admin) list.push("DERIVADA")
  return list
}
