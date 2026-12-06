import { apiFetch } from "@/shared/api/client"
import { addDays, toLimaISO } from "@/shared/lib/lima-time"
import type {
  AuditPageOut,
  BlockIn,
  BlockOut,
  BlockResultOut,
  BlockUpdateIn,
  OrgUnitAdminOut,
  OrgUnitCreateIn,
  OrgUnitUpdateIn,
  SettingOut,
  SpaceAdminOut,
  SpaceUpdateIn,
} from "@/shared/api/types"

export const fetchAdminSpaces = () => apiFetch<SpaceAdminOut[]>("/admin/spaces")
export const updateSpace = (id: string, body: SpaceUpdateIn) =>
  apiFetch<SpaceAdminOut>(`/admin/spaces/${id}`, { method: "PATCH", body })

export const fetchBlocks = () => apiFetch<BlockOut[]>("/staff/blocks")
export const createBlock = (body: BlockIn) => apiFetch<BlockResultOut>("/staff/blocks", { method: "POST", body })
export const updateBlock = (id: string, body: BlockUpdateIn) =>
  apiFetch<BlockResultOut>(`/staff/blocks/${id}`, { method: "PATCH", body })
export const deleteBlock = (id: string) => apiFetch<void>(`/staff/blocks/${id}`, { method: "DELETE" })

export const fetchSettings = () => apiFetch<SettingOut[]>("/admin/settings")
export const updateSetting = (key: string, value: string | number | boolean) =>
  apiFetch<SettingOut>(`/admin/settings/${key}`, { method: "PUT", body: { value } })

export const fetchOrgUnits = () => apiFetch<OrgUnitAdminOut[]>("/admin/org-units")
export const createOrgUnit = (body: OrgUnitCreateIn) => apiFetch<OrgUnitAdminOut>("/admin/org-units", { method: "POST", body })
export const updateOrgUnit = (id: string, body: OrgUnitUpdateIn) =>
  apiFetch<OrgUnitAdminOut>(`/admin/org-units/${id}`, { method: "PATCH", body })

export const AUDIT_PAGE_SIZE = 20
export interface AuditFilters {
  entity: string
  action: string
  actor: string
  /** Fechas Lima `YYYY-MM-DD`. */
  from: string
  to: string
  page: number
}

export function fetchAudit({ entity, action, actor, from, to, page }: AuditFilters) {
  const params = new URLSearchParams({ page: String(page), page_size: String(AUDIT_PAGE_SIZE) })
  if (entity) params.set("entity", entity)
  if (action) params.set("action", action)
  if (actor.trim()) params.set("actor", actor.trim())
  // Desde = inicio del día; hasta = inicio del día siguiente (Lima), para incluir todo el día elegido.
  if (from) params.set("from", toLimaISO(from, "00:00"))
  if (to) params.set("to", toLimaISO(addDays(to, 1), "00:00"))
  return apiFetch<AuditPageOut>(`/admin/audit?${params}`)
}
