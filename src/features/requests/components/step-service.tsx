import { useState, type FormEvent } from "react"
import { SERVICE_INFO, serviceCapacity, type ServiceGroup } from "@/features/catalog/services"
import { FormAlert } from "@/features/auth/components/form-fields"
import type { Service } from "@/shared/api/types"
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
  const current = groups.some((g) => g.service === selected) ? selected : null

  function submit(event: FormEvent) {
    event.preventDefault()
    if (current) onNext(current)
    else setMissing(true)
  }

  if (loading) return <p role="status" className="text-muted-foreground">Cargando espacios…</p>
  if (loadError) return <FormAlert message="No pudimos cargar los espacios. Recarga la página e inténtalo de nuevo." />

  return (
    <form onSubmit={submit} noValidate>
      <FormAlert message={serverError} />
      <fieldset>
        <legend className="mb-3 text-muted-foreground">¿Qué espacio necesitas?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group) => {
            const info = SERVICE_INFO[group.service]
            const capacity = serviceCapacity(group)
            const Icon = info.icon
            const checked = current === group.service
            return (
              <label
                key={group.service}
                className={cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-accent",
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
                  onChange={() => {
                    setSelected(group.service)
                    setMissing(false)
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
