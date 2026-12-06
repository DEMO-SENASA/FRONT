import { useState, type FormEvent } from "react"
import { isKitchenCard, isKitchenService, KITCHEN_DINING_INFO, mergeKitchenGroups, SERVICE_INFO, serviceCapacity, type ServiceGroup } from "@/features/catalog/services"
import { FormAlert } from "@/features/auth/components/form-fields"
import type { Service } from "@/shared/api/types"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { cn } from "@/shared/lib/utils"
import { StepActions } from "./wizard-ui"

type Props = {
  groups: ServiceGroup[]
  loading: boolean
  loadError: boolean
  value: Service | null
  serverError?: string | null
  onNext: (service: Service) => void
}

export function StepService({ groups, loading, loadError, value, serverError, onNext }: Props) {
  const [selected, setSelected] = useState<Service | null>(value)
  const [missing, setMissing] = useState(false)
  const cards = mergeKitchenGroups(groups)
  // Cocina y comedor comparten una tarjeta; el servicio definitivo se fija en el paso siguiente.
  const cardOf = (service: Service | null): Service | null => (isKitchenService(service) && cards.some(isKitchenCard) ? "COCINA" : service)
  const current = cards.some((g) => g.service === cardOf(selected)) ? selected : null

  function submit(event: FormEvent) {
    event.preventDefault()
    if (current) onNext(current)
    else setMissing(true)
  }

  if (loading) {
    return (
      <div role="status" className="grid gap-3 sm:grid-cols-2">
        <span className="sr-only">Cargando espacios…</span>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    )
  }
  if (loadError) return <FormAlert message="No pudimos cargar los espacios. Recarga la página e inténtalo de nuevo." />

  return (
    <form onSubmit={submit} noValidate>
      <FormAlert message={serverError} />
      <fieldset>
        <legend className="mb-3 text-muted-foreground">¿Qué espacio necesitas? Al elegir uno pasas al siguiente paso.</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {cards.map((group) => {
            const merged = isKitchenCard(group)
            const info = merged ? KITCHEN_DINING_INFO : SERVICE_INFO[group.service]
            const capacity = serviceCapacity(group)
            const Icon = info.icon
            const checked = cardOf(current) === group.service
            return (
              <label
                key={group.service}
                className={cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-accent motion-reduce:transition-none",
                  "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                  checked && "border-primary bg-accent ring-1 ring-primary",
                )}
              >
                <input
                  type="radio"
                  name="service"
                  value={group.service}
                  checked={checked}
                  className="sr-only"
                  onChange={() => setMissing(false)}
                  // Elegir una tarjeta avanza solo (clic, Espacio o flechas); `onClick` también cubre la ya marcada por `?servicio=`.
                  onClick={() => {
                    const chosen = merged && isKitchenService(selected) ? selected : group.service
                    setSelected(chosen)
                    onNext(chosen)
                  }}
                />
                <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
                <span className="space-y-1">
                  <span className="block font-semibold">{info.label}</span>
                  <span className="block text-sm text-muted-foreground">
                    {group.service === "HOSPEDAJE" ? `${group.spaces.length} habitaciones para alojamiento temporal.` : info.description}
                  </span>
                  {capacity !== null && (
                    <span className="block text-sm text-muted-foreground">
                      {group.service === "ESTACIONAMIENTO" ? `${capacity} plazas` : `Capacidad: ${capacity} personas`}
                    </span>
                  )}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      {missing && <p role="alert" className="mt-3 text-sm text-danger">Elige un espacio para continuar.</p>}
      <StepActions />
    </form>
  )
}
