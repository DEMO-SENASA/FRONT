import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query"
import type { BlockIn, BlockUpdateIn, OrgUnitCreateIn, OrgUnitUpdateIn, SpaceUpdateIn } from "@/shared/api/types"
import * as api from "./api"

const SPACES_KEY = ["admin", "spaces"] as const
const BLOCKS_KEY = ["admin", "blocks"] as const
const SETTINGS_KEY = ["admin", "settings"] as const
const UNITS_KEY = ["admin", "org-units"] as const

export const useAdminSpaces = () => useQuery({ queryKey: SPACES_KEY, queryFn: api.fetchAdminSpaces })
export const useBlocks = () => useQuery({ queryKey: BLOCKS_KEY, queryFn: api.fetchBlocks })
export const useSettings = () => useQuery({ queryKey: SETTINGS_KEY, queryFn: api.fetchSettings })
export const useAdminOrgUnits = () => useQuery({ queryKey: UNITS_KEY, queryFn: api.fetchOrgUnits })

function useInvalidating<TVars, TData>(fn: (vars: TVars) => Promise<TData>, keys: QueryKey[]) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
}

// Los espacios, bloqueos y parámetros también alimentan el catálogo, la disponibilidad y el calendario.
const CATALOG: QueryKey[] = [["spaces"], ["availability"]]
const CALENDAR: QueryKey[] = [["staff", "calendar"], ["availability"]]

export const useUpdateSpace = () =>
  useInvalidating(({ id, ...body }: { id: string } & SpaceUpdateIn) => api.updateSpace(id, body), [SPACES_KEY, ...CATALOG])
export const useCreateBlock = () => useInvalidating((body: BlockIn) => api.createBlock(body), [BLOCKS_KEY, ...CALENDAR])
export const useUpdateBlock = () =>
  useInvalidating(({ id, ...body }: { id: string } & BlockUpdateIn) => api.updateBlock(id, body), [BLOCKS_KEY, ...CALENDAR])
export const useDeleteBlock = () => useInvalidating((id: string) => api.deleteBlock(id), [BLOCKS_KEY, ...CALENDAR])
export const useUpdateSetting = () =>
  useInvalidating(({ key, value }: { key: string; value: string | number | boolean }) => api.updateSetting(key, value), [SETTINGS_KEY, ...CATALOG])
export const useCreateOrgUnit = () => useInvalidating((body: OrgUnitCreateIn) => api.createOrgUnit(body), [UNITS_KEY, ["org-units"]])
export const useUpdateOrgUnit = () =>
  useInvalidating(({ id, ...body }: { id: string } & OrgUnitUpdateIn) => api.updateOrgUnit(id, body), [UNITS_KEY, ["org-units"]])

export const useAudit = (filters: api.AuditFilters) =>
  useQuery({ queryKey: ["admin", "audit", filters], queryFn: () => api.fetchAudit(filters), placeholderData: (prev) => prev })
