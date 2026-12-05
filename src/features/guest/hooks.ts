import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/shared/api/client"
import type { GuestSessionOut } from "@/shared/api/types"
import * as api from "./api"

export const GUEST_KEY = ["guest", "me"] as const

/** Sesión de invitado: `null` si no hay (401), `undefined` mientras carga. */
export function useGuestSession() {
  return useQuery({
    queryKey: GUEST_KEY,
    queryFn: async (): Promise<GuestSessionOut | null> => {
      try {
        return await api.fetchGuestMe()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    retry: false,
    staleTime: 60_000,
  })
}

export const useRequestCode = () => useMutation({ mutationFn: api.requestEmailCode })

export function useVerifyCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.verifyCode,
    onSuccess: (session) => queryClient.setQueryData(GUEST_KEY, session),
  })
}

export function useGuestLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.guestLogout,
    onSettled: () => queryClient.setQueryData(GUEST_KEY, null),
  })
}
