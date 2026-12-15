import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/shared/api/client"
import { resetSessionCache } from "@/shared/api/reset-session-cache"
import { clearExpired, clearSession } from "@/shared/api/session"
import { GUEST_KEY } from "@/shared/api/session-keys"
import type { GuestSessionOut } from "@/shared/api/types"
import * as api from "./api"

export { GUEST_KEY }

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
    onSuccess: (session) => {
      clearExpired()
      queryClient.setQueryData(GUEST_KEY, session)
    },
  })
}

export function useGuestLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: api.guestLogout,
    onSettled: () => {
      clearSession()
      // La caché contiene solicitudes del correo verificado.
      resetSessionCache(queryClient)
      toast.success("Sesión cerrada")
      void navigate("/")
    },
  })
}
