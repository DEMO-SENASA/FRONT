import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { ApiError } from "@/shared/api/client"
import type { MeOut, Role } from "@/shared/api/types"
import * as api from "./api"

export const ME_KEY = ["auth", "me"] as const

/** Usuario en sesión: `null` si no hay sesión (401), `undefined` mientras carga. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async (): Promise<MeOut | null> => {
      try {
        return await api.fetchMe()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    retry: false,
    staleTime: 60_000,
  })
}

export function hasRole(me: MeOut | null | undefined, ...roles: Role[]): boolean {
  return !!me && roles.some((role) => me.roles.includes(role))
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.login,
    onSuccess: (me) => queryClient.setQueryData(ME_KEY, me),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: api.logout,
    onSettled: () => {
      queryClient.clear()
      queryClient.setQueryData(ME_KEY, null)
      void navigate("/")
    },
  })
}

export const useRegister = () => useMutation({ mutationFn: api.register })
export const useActivate = () => useMutation({ mutationFn: api.activate })
export const useForgotPassword = () => useMutation({ mutationFn: api.forgotPassword })
export const useResetPassword = () => useMutation({ mutationFn: api.resetPassword })

export const useOrgUnits = () =>
  useQuery({ queryKey: ["org-units"], queryFn: api.fetchOrgUnits, staleTime: 5 * 60_000 })
