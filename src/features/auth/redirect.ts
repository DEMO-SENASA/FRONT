import type { MeOut } from "@/shared/api/types"
import { hasRole } from "./hooks"

/** Acepta solo rutas internas (`/algo`); rechaza `//host`, `/\host` y URLs absolutas. */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null
  return next
}

export function homeFor(me: MeOut): string {
  return hasRole(me, "REVISOR", "APROBADOR", "ADMIN") ? "/gestion" : "/app"
}
