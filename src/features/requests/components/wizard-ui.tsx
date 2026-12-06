import type { ReactNode } from "react"
import { Check } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

/** Indicador de pasos: en móvil muestra "Paso N de M" y el nombre del actual; en pantallas anchas, todos los nombres. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <nav aria-label="Pasos de la solicitud" className="mb-6">
      <p className="mb-2 text-sm font-medium text-muted-foreground sm:hidden">
        Paso {current + 1} de {steps.length}: {steps[current]}
      </p>
      <ol className="flex gap-2">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === current ? "step" : undefined}
            className={cn("flex flex-1 flex-col gap-2 sm:flex-row sm:items-center", i === current ? "text-foreground" : "text-muted-foreground")}
          >
            <span
              aria-hidden="true"
              className={cn("h-1.5 rounded-full sm:hidden", i <= current ? "bg-primary" : "bg-border")}
            />
            <span
              aria-hidden="true"
              className={cn(
                "hidden size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold sm:flex",
                i < current && "border-primary bg-primary text-primary-foreground",
                i === current && "border-primary text-primary",
              )}
            >
              {i < current ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn("hidden text-sm sm:inline", i === current && "font-semibold")}>
              <span className="sr-only">Paso {i + 1}: </span>
              {label}
              {i < current && <span className="sr-only"> (completado)</span>}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/**
 * Atrás / Siguiente. En móvil (< md) van en una barra fija inferior (respeta el área segura del equipo);
 * el espaciador evita que la barra tape el final del formulario.
 */
export function StepActions({
  onBack,
  nextLabel = "Siguiente",
  pending,
}: {
  onBack?: () => void
  nextLabel?: string
  pending?: boolean
}) {
  return (
    <>
      <div aria-hidden="true" className="h-20 md:hidden" />
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          "md:static md:z-auto md:mt-6 md:justify-between md:border-0 md:bg-transparent md:p-0",
        )}
      >
        {onBack ? (
          <Button type="button" variant="outline" size="lg" className="h-11 flex-1 md:h-10 md:flex-none" onClick={onBack} disabled={pending}>
            Atrás
          </Button>
        ) : (
          <span className="hidden md:block" />
        )}
        <Button type="submit" size="lg" className="h-11 flex-1 md:h-10 md:flex-none" disabled={pending}>
          {nextLabel}
        </Button>
      </div>
    </>
  )
}

export type SummaryRow = [label: string, value: ReactNode]

export function SummaryList({ rows }: { rows: SummaryRow[] }) {
  return (
    <dl className="divide-y rounded-md border bg-card">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="break-words font-medium sm:col-span-2">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
