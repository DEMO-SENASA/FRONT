import { BedDouble, CarFront, ChefHat, Presentation, Utensils } from "lucide-react"
import type { ComponentType } from "react"
import type { RequestItemOut, Service, SpaceOut } from "@/shared/api/types"

export const SERVICES: Service[] = ["AUDITORIO", "COCINA", "COMEDOR", "HOSPEDAJE", "ESTACIONAMIENTO"]

export const isService = (value: string | null): value is Service => SERVICES.includes(value as Service)

export const SERVICE_INFO: Record<Service, { label: string; description: string; icon: ComponentType<{ className?: string }> }> = {
  AUDITORIO: { label: "Auditorio", description: "Eventos, capacitaciones y reuniones con aforo amplio.", icon: Presentation },
  COCINA: { label: "Cocina", description: "Cocina equipada para actividades institucionales.", icon: ChefHat },
  COMEDOR: { label: "Comedor", description: "Ambiente para almuerzos y encuentros.", icon: Utensils },
  HOSPEDAJE: { label: "Hospedaje", description: "16 habitaciones para alojamiento temporal.", icon: BedDouble },
  ESTACIONAMIENTO: { label: "Estacionamiento", description: "Adicional del auditorio", icon: CarFront },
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

/** Servicios que un invitado (sin cuenta) puede solicitar. El estacionamiento solo va como adicional del auditorio. */
export const GUEST_SERVICES: Service[] = ["AUDITORIO", "HOSPEDAJE"]

/** Deja solo los servicios que el tipo de solicitante puede pedir. */
export const groupsForAudience = (groups: ServiceGroup[], guest: boolean): ServiceGroup[] =>
  guest ? groups.filter((g) => GUEST_SERVICES.includes(g.service)) : groups

// ---- Cocina y comedor: una sola tarjeta y una sola solicitud ----

export const isKitchenService = (service: Service | null): service is "COCINA" | "COMEDOR" => service === "COCINA" || service === "COMEDOR"

export type KitchenChoice = "COCINA" | "COMEDOR" | "AMBOS"
export const KITCHEN_CHOICES: { value: KitchenChoice; label: string }[] = [
  { value: "COCINA", label: "Solo cocina" },
  { value: "COMEDOR", label: "Solo comedor" },
  { value: "AMBOS", label: "Cocina y comedor" },
]
export const KITCHEN_DINING_INFO = {
  label: "Cocina y comedor",
  description: "Elige cocina, comedor o ambos en una sola solicitud (solo personal SENASA).",
  icon: ChefHat,
}

/** Une los grupos de cocina y comedor en uno (se muestra como una sola tarjeta). El servicio del grupo es COCINA. */
export function mergeKitchenGroups(groups: ServiceGroup[]): ServiceGroup[] {
  const kitchen = groups.filter((g) => isKitchenService(g.service))
  if (kitchen.length < 2) return groups
  const merged: ServiceGroup = { service: "COCINA", spaces: kitchen.flatMap((g) => g.spaces), external: kitchen.every((g) => g.external) }
  return groups.flatMap((g) => (g.service === "COCINA" ? [merged] : g.service === "COMEDOR" ? [] : [g]))
}

/** La tarjeta del grupo es la unión de cocina y comedor (con el catálogo sin cargar, también). */
export const isKitchenCard = (group: ServiceGroup): boolean =>
  group.service === "COCINA" && (group.spaces.length === 0 || group.spaces.some((sp) => sp.service === "COMEDOR"))

/** `service` que espera el BACK según lo elegido: COCINA si incluye la cocina; si no, COMEDOR. */
export const kitchenServiceFor = (choice: KitchenChoice): "COCINA" | "COMEDOR" => (choice === "COMEDOR" ? "COMEDOR" : "COCINA")

/** Espacios de la solicitud de cocina/comedor según la elección (cocina primero). */
export function kitchenSpaces(spaces: SpaceOut[], choice: KitchenChoice): SpaceOut[] {
  const wanted: Service[] = choice === "AMBOS" ? ["COCINA", "COMEDOR"] : [choice]
  return wanted.flatMap((service) => spaces.filter((s) => s.service === service).slice(0, 1))
}

// ---- Ítems de una solicitud ----

/** "Cocina y comedor" si la solicitud pide ambos; si no, la etiqueta del servicio. */
export function serviceLabel(service: Service, items: RequestItemOut[] = []): string {
  const kitchen = isKitchenService(service) && items.some((i) => i.space.service === "COCINA") && items.some((i) => i.space.service === "COMEDOR")
  return kitchen ? KITCHEN_DINING_INFO.label : SERVICE_INFO[service].label
}

export const unitsText = (units: number) => `${units} ${units === 1 ? "plaza" : "plazas"}`

/** Texto de un ítem: nombre del espacio y, si son plazas, su cantidad. */
export const itemText = (item: RequestItemOut) =>
  item.space.service === "ESTACIONAMIENTO" || item.units > 1 ? `${item.space.name} · ${unitsText(item.units)}` : item.space.name
