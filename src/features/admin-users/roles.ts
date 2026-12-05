import type { Role } from "@/shared/api/types"

export const ROLE_LABELS: Record<Role, string> = {
  SOLICITANTE: "Solicitante",
  REVISOR: "Revisor",
  APROBADOR: "Aprobador",
  ADMIN: "Administrador",
}
