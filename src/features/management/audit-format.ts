import type { AuditAction } from "@/shared/api/types"
import { SETTINGS_META } from "./settings-meta"

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  SETTING_UPDATED: "Parámetro actualizado",
  SPACE_UPDATED: "Espacio actualizado",
  BLOCK_CREATED: "Bloqueo creado",
  BLOCK_UPDATED: "Bloqueo actualizado",
  BLOCK_DELETED: "Bloqueo eliminado",
  ORG_UNIT_CREATED: "Unidad creada",
  ORG_UNIT_UPDATED: "Unidad actualizada",
  USER_CREATED: "Usuario creado",
  USER_UPDATED: "Usuario actualizado",
  USER_ROLES_CHANGED: "Roles cambiados",
  USER_DEACTIVATED: "Usuario desactivado",
  USER_ACTIVATED: "Usuario activado",
}

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  setting: "Parámetro",
  space: "Espacio",
  block: "Bloqueo",
  org_unit: "Unidad",
  user: "Usuario",
}

const FIELD_LABELS: Record<string, string> = {
  value: "Valor",
  name: "Nombre",
  code: "Código",
  description: "Descripción",
  capacity: "Capacidad",
  is_active: "Activo",
  active: "Activo",
  open_time: "Apertura",
  close_time: "Cierre",
  start_at: "Inicio",
  end_at: "Fin",
  reason: "Motivo",
  space_id: "Espacio",
  full_name: "Nombre",
  email: "Correo",
  phone: "Teléfono",
  position: "Cargo",
  org_unit: "Unidad",
  org_unit_id: "Unidad",
  roles: "Roles",
  status: "Estado",
}

export const auditFieldLabel = (field: string) => FIELD_LABELS[field] ?? SETTINGS_META[field]?.label ?? field.replace(/_/g, " ")

export const shortId = (id: string | null) => (id ? id.slice(0, 8) : "")

export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "Sí" : "No"
  if (Array.isArray(value)) return value.map(formatAuditValue).join(", ")
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

export const truncate = (text: string, max = 60) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

export interface ChangeLine {
  field: string
  /** Texto completo (para `title`). */
  full: string
  /** Texto mostrado. */
  text: string
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

export function describeChanges(changes: Record<string, unknown>): ChangeLine[] {
  return Object.entries(changes).map(([key, raw]) => {
    const field = auditFieldLabel(key)
    let full: string
    if (isRecord(raw) && raw.changed === true) full = `${field}: modificado`
    else if (isRecord(raw) && ("from" in raw || "to" in raw)) full = `${field}: ${formatAuditValue(raw.from)} → ${formatAuditValue(raw.to)}`
    else full = `${field}: ${formatAuditValue(raw)}`
    const prefix = `${field}: `
    return { field: key, full, text: prefix + truncate(full.slice(prefix.length), 70) }
  })
}
