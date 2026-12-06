import { apiFetch } from "@/shared/api/client"
import type { CalendarOut, Service } from "@/shared/api/types"

export type CalendarParams = { from: string; to: string; service: Service | ""; includePending: boolean }

export function fetchCalendar({ from, to, service, includePending }: CalendarParams) {
  const qs = new URLSearchParams({ from, to })
  if (service) qs.set("service", service)
  if (includePending) qs.set("include_pending", "true")
  return apiFetch<CalendarOut>(`/staff/calendar?${qs.toString()}`)
}
