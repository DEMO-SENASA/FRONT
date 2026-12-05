import { BedDouble, CarFront, ChefHat, Presentation, Utensils } from "lucide-react"
import type { ComponentType } from "react"
import type { Service, SpaceOut } from "@/shared/api/types"

export const SERVICES: Service[] = ["AUDITORIO", "COCINA", "COMEDOR", "HOSPEDAJE", "ESTACIONAMIENTO"]

export const isService = (value: string | null): value is Service => SERVICES.includes(value as Service)

export const SERVICE_INFO: Record<Service, { label: string; description: string; icon: ComponentType<{ className?: string }> }> = {
  AUDITORIO: { label: "Auditorio", description: "Eventos, capacitaciones y reuniones con aforo amplio.", icon: Presentation },
  COCINA: { label: "Cocina", description: "Cocina equipada para actividades institucionales.", icon: ChefHat },
  COMEDOR: { label: "Comedor", description: "Ambiente para almuerzos y encuentros.", icon: Utensils },
  HOSPEDAJE: { label: "Hospedaje", description: "16 habitaciones para alojamiento temporal.", icon: BedDouble },
  ESTACIONAMIENTO: { label: "Estacionamiento", description: "Plazas de estacionamiento para visitantes.", icon: CarFront },
}

export type ServiceGroup = { service: Service; spaces: SpaceOut[]; external: boolean }

/** Agrupa los espacios por servicio en el orden canónico. */
export function groupByService(spaces: SpaceOut[]): ServiceGroup[] {
  return SERVICES.flatMap((service) => {
    const group = spaces.filter((s) => s.service === service)
    return group.length ? [{ service, spaces: group, external: group.some((s) => s.allow_external) }] : []
  })
}

/** Capacidad visible del servicio: la del espacio único (aforo o plazas); nada para hospedaje. */
export function serviceCapacity(group: ServiceGroup): number | null {
  return group.spaces.length === 1 ? (group.spaces[0]?.capacity ?? null) : null
}
