import { apiFetch } from "@/shared/api/client"
import type { ActivityTypeOut, AvailabilityOut, Service, SpaceOut } from "@/shared/api/types"

export type Audience = "external" | "internal"

export const fetchSpaces = (audience?: Audience) =>
  apiFetch<SpaceOut[]>(`/spaces${audience ? `?for=${audience}` : ""}`)

export const fetchActivityTypes = (service: Service) =>
  apiFetch<ActivityTypeOut[]>(`/activity-types?service=${service}`)

export type AvailabilityParams = { spaceId?: string; service?: Service; from: string; to: string }

export function fetchAvailability({ spaceId, service, from, to }: AvailabilityParams) {
  const qs = new URLSearchParams({ from, to })
  if (spaceId) qs.set("space_id", spaceId)
  else if (service) qs.set("service", service)
  return apiFetch<AvailabilityOut>(`/availability?${qs.toString()}`)
}
