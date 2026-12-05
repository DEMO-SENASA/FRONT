import { apiFetch } from "@/shared/api/client"
import type { RequestDetailOut, RequestIn, RequestPageOut, RequestStatus } from "@/shared/api/types"

export type RequestMode = "internal" | "guest"

/** Desde dónde se consulta una solicitud: cuenta interna, sesión de invitado o enlace con token. */
export type RequestScope =
  | { kind: "internal"; id: string }
  | { kind: "guest"; code: string }
  | { kind: "tracking"; code: string; token: string }

export const createRequest = (mode: RequestMode, body: RequestIn) =>
  apiFetch<RequestDetailOut>(mode === "guest" ? "/guest/requests" : "/requests", { method: "POST", body })

export type MineFilters = { status: RequestStatus | ""; page: number }
export const PAGE_SIZE = 10

const query = (params: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()

export const fetchMine = ({ status, page }: MineFilters) =>
  apiFetch<RequestPageOut>(`/requests/mine?${query({ ...(status ? { status } : {}), page, page_size: PAGE_SIZE })}`)

export const fetchGuestRequests = (page: number) =>
  apiFetch<RequestPageOut>(`/guest/requests?${query({ page, page_size: PAGE_SIZE })}`)

const basePath = (scope: RequestScope) =>
  scope.kind === "internal"
    ? `/requests/${scope.id}`
    : scope.kind === "guest"
      ? `/guest/requests/${encodeURIComponent(scope.code)}`
      : `/tracking/${encodeURIComponent(scope.code)}`

export const fetchDetail = (scope: RequestScope) =>
  apiFetch<RequestDetailOut>(scope.kind === "tracking" ? `${basePath(scope)}?t=${encodeURIComponent(scope.token)}` : basePath(scope))

export const cancelRequest = (scope: RequestScope, reason: string) =>
  apiFetch<RequestDetailOut>(`${basePath(scope)}/cancel`, {
    method: "POST",
    body: scope.kind === "tracking" ? { t: scope.token, reason } : { reason },
  })

export const resubmitRequest = (scope: RequestScope, body: RequestIn) =>
  apiFetch<RequestDetailOut>(basePath(scope), { method: "PUT", body })
