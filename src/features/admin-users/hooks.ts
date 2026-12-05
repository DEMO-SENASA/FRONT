import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import type { Role, UserAdminUpdateIn } from "@/shared/api/types"
import * as api from "./api"

const USERS_KEY = ["admin", "users"] as const

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])
  return debounced
}

export const useUsers = (filters: api.UserFilters) =>
  useQuery({
    queryKey: [...USERS_KEY, filters],
    queryFn: () => api.fetchUsers(filters),
    placeholderData: keepPreviousData,
  })

function useInvalidating<TVars, TData>(fn: (vars: TVars) => Promise<TData>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  })
}

export const useUpdateUser = () =>
  useInvalidating(({ id, ...body }: { id: string } & UserAdminUpdateIn) => api.updateUser(id, body))
export const useSetRoles = () =>
  useInvalidating(({ id, roles }: { id: string; roles: Role[] }) => api.setUserRoles(id, roles))
export const useSendActivation = () => useInvalidating((id: string) => api.sendActivationLink(id))
