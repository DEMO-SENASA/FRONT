import { apiFetch } from "@/shared/api/client"
import type { Role, UserAdminOut, UserAdminUpdateIn, UserPageOut, UserStatus } from "@/shared/api/types"

export interface UserFilters {
  q: string
  role: Role | ""
  status: UserStatus | ""
  page: number
}

export const PAGE_SIZE = 20

export function fetchUsers({ q, role, status, page }: UserFilters) {
  const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) })
  if (q.trim()) params.set("q", q.trim())
  if (role) params.set("role", role)
  if (status) params.set("status", status)
  return apiFetch<UserPageOut>(`/admin/users?${params}`)
}

export const updateUser = (id: string, body: UserAdminUpdateIn) =>
  apiFetch<UserAdminOut>(`/admin/users/${id}`, { method: "PATCH", body })
export const setUserRoles = (id: string, roles: Role[]) =>
  apiFetch<UserAdminOut>(`/admin/users/${id}/roles`, { method: "PUT", body: { roles } })
export const sendActivationLink = (id: string) =>
  apiFetch<void>(`/admin/users/${id}/activation-link`, { method: "POST" })
