import { useQuery } from "@tanstack/react-query"
import type { Service } from "@/shared/api/types"
import { PARKING_CAPACITY } from "@/features/requests/schemas"
import * as api from "./api"

export const useSpaces = (audience?: api.Audience) =>
  useQuery({ queryKey: ["spaces", audience ?? "all"], queryFn: () => api.fetchSpaces(audience), staleTime: 5 * 60_000 })

export const useActivityTypes = (service: Service | undefined) =>
  useQuery({
    queryKey: ["activity-types", service],
    queryFn: () => api.fetchActivityTypes(service as Service),
    enabled: !!service,
    staleTime: 5 * 60_000,
  })

/** Disponibilidad de un espacio o servicio entre dos instantes ISO. Se desactiva con `enabled: false`. */
export function useAvailability(params: api.AvailabilityParams & { enabled?: boolean }) {
  const { enabled = true, ...rest } = params
  return useQuery({
    queryKey: ["availability", rest],
    queryFn: () => api.fetchAvailability(rest),
    enabled: enabled && !!(rest.spaceId || rest.service),
    staleTime: 15_000,
  })
}

/** Plazas del estacionamiento: las del catálogo (sin filtro) si lo trae; si no, la constante de respaldo. */
export function useParkingCapacity(): number {
  const { data } = useSpaces()
  return data?.find((s) => s.service === "ESTACIONAMIENTO")?.capacity ?? PARKING_CAPACITY
}
