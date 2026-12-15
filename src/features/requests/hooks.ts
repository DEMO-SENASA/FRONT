import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import * as api from "./api"

export function useCreateRequest(mode: api.RequestMode) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Parameters<typeof api.createRequest>[1]) => api.createRequest(mode, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mode === "guest" ? ["guest", "requests"] : ["requests"] })
      void queryClient.invalidateQueries({ queryKey: ["availability"] })
    },
  })
}

export const useMyRequests = (filters: api.MineFilters) =>
  useQuery({ queryKey: ["requests", "mine", filters], queryFn: () => api.fetchMine(filters), placeholderData: keepPreviousData })

export const useGuestRequests = (page: number, enabled = true) =>
  useQuery({ queryKey: ["guest", "requests", "list", page], queryFn: () => api.fetchGuestRequests(page), enabled, placeholderData: keepPreviousData })

export const detailKey = (scope: api.RequestScope) =>
  scope.kind === "internal" ? ["requests", scope.id] : scope.kind === "guest" ? ["guest", "requests", scope.code] : ["tracking", scope.code]

export const useRequestDetail = (scope: api.RequestScope, enabled = true) =>
  useQuery({ queryKey: detailKey(scope), queryFn: () => api.fetchDetail(scope), enabled, retry: false })

/** Tras cambiar una solicitud se refrescan el detalle y las listas (el estado cambió). */
function useAfterChange(scope: api.RequestScope) {
  const queryClient = useQueryClient()
  return (detail: Awaited<ReturnType<typeof api.cancelRequest>>) => {
    queryClient.setQueryData(detailKey(scope), detail)
    const root = scope.kind === "internal" ? ["requests"] : scope.kind === "guest" ? ["guest", "requests"] : ["tracking"]
    void queryClient.invalidateQueries({ queryKey: root })
    void queryClient.invalidateQueries({ queryKey: ["availability"] })
  }
}

export function useCancelRequest(scope: api.RequestScope) {
  const done = useAfterChange(scope)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reason: string) => api.cancelRequest(scope, reason),
    onSuccess: done,
    // Si venció el plazo, se recarga el detalle para traer el estado actual.
    onError: () => void queryClient.invalidateQueries({ queryKey: detailKey(scope) }),
  })
}

export function useResubmitRequest(scope: api.RequestScope) {
  const done = useAfterChange(scope)
  return useMutation({ mutationFn: (body: Parameters<typeof api.resubmitRequest>[1]) => api.resubmitRequest(scope, body), onSuccess: done })
}
