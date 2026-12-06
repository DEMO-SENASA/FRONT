import { hasRole, useMe } from "@/features/auth/hooks"
import type { NavItem } from "./nav-bar"

/** Agrega el enlace a Gestión solo si el usuario tiene rol de revisor, aprobador o administrador. */
export function useNavItems(base: NavItem[]): NavItem[] {
  const { data: me } = useMe()
  return hasRole(me, "REVISOR", "APROBADOR", "ADMIN") ? [...base, { to: "/gestion", label: "Gestión" }] : base
}
