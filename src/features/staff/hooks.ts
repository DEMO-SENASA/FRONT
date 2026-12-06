import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import * as api from "./api"
import type { InboxFilters } from "./filters"

export const staffDetailKey = (id: string) => ["staff", "request", id] as const

export const useInbox = (filters: InboxFilters) =>
  useQuery({ queryKey: ["staff", "inbox", filters], queryFn: () => api.fetchInbox(filters), placeholderData: keepPreviousData })

export const useCounters = () => useQuery({ queryKey: ["staff", "counters"], queryFn: api.fetchCounters })

export const useStaffDetail = (id: string) =>
  useQuery({ queryKey: staffDetailKey(id), queryFn: () => api.fetchStaffDetail(id), retry: false })

/** Ejecuta una acción; luego actualiza el detalle y refresca bandeja y contadores. */
export function useStaffAction(id: string, action: api.StaffAction) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body?: api.ActionBody) => api.runAction(id, action, body),
    onSuccess: (detail) => {
      queryClient.setQueryData(staffDetailKey(id), detail)
      void queryClient.invalidateQueries({ queryKey: ["staff", "inbox"] })
      void queryClient.invalidateQueries({ queryKey: ["staff", "counters"] })
      void queryClient.invalidateQueries({ queryKey: ["availability"] })
    },
  })
}
