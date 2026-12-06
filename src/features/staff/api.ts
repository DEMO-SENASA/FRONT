import { apiFetch } from "@/shared/api/client"
import type { ApproveIn, CountersOut, RescheduleIn, StaffRequestDetailOut, StaffRequestPageOut } from "@/shared/api/types"
import { filtersToQuery, type InboxFilters } from "./filters"

export const fetchInbox = (filters: InboxFilters) => apiFetch<StaffRequestPageOut>(`/staff/requests?${filtersToQuery(filters)}`)
export const fetchCounters = () => apiFetch<CountersOut>("/staff/requests/counters")
export const fetchStaffDetail = (id: string) => apiFetch<StaffRequestDetailOut>(`/staff/requests/${id}`)

/** Acciones del flujo (nombres como los devuelve `allowed_actions`). */
export type StaffAction = "start-review" | "observe" | "forward" | "approve" | "reject" | "cancel" | "reschedule"
export type ActionBody = { reason?: string } | { note?: string } | ApproveIn | RescheduleIn | undefined

export const runAction = (id: string, action: StaffAction, body?: ActionBody) =>
  apiFetch<StaffRequestDetailOut>(`/staff/requests/${id}/${action}`, { method: "POST", body: body ?? {} })
