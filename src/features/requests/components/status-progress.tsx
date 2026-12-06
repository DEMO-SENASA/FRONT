import { Ban, Check, CheckCircle2, XCircle } from "lucide-react"
import type { ComponentType } from "react"
import type { RequestStatus } from "@/shared/api/types"
import { cn } from "@/shared/lib/utils"
import { STATUS_INFO } from "../status"

type Stage = { label: string; tone: "info" | "success" | "danger" | "muted" | "warning"; Icon?: ComponentType<{ className?: string }> }

/** Etapa actual (0 Recibida, 1 En revisión, 2 Respuesta) y cómo se rotula esa etapa según el estado. */
function stageOf(status: RequestStatus): { index: number; current: Stage } {
  const label = STATUS_INFO[status].label
  switch (status) {
    case "PENDIENTE":
      return { index: 0, current: { label: "Recibida", tone: "info" } }
    case "APROBADA":
      return { index: 2, current: { label, tone: "success", Icon: CheckCircle2 } }
    case "RECHAZADA":
      return { index: 2, current: { label, tone: "danger", Icon: XCircle } }
    case "CANCELADA":
      return { index: 2, current: { label, tone: "muted", Icon: Ban } }
    case "OBSERVADA":
      return { index: 1, current: { label, tone: "warning" } }
    default:
      return { index: 1, current: { label, tone: "info" } }
  }
}

const TONE = {
  info: "border-info bg-info text-info-foreground",
  success: "border-success bg-success text-success-foreground",
  danger: "border-danger bg-danger text-danger-foreground",
  warning: "border-warning bg-warning text-warning-foreground",
  muted: "border-border bg-muted text-muted-foreground",
} as const

const TEXT = { info: "text-foreground", success: "text-success", danger: "text-danger", warning: "text-warning", muted: "text-muted-foreground" } as const

/** Progreso del trámite: Recibida → En revisión → Respuesta, con el estado actual resaltado (icono + texto, no solo color). */
export function StatusProgress({ status }: { status: RequestStatus }) {
  const { index, current } = stageOf(status)
  const labels = ["Recibida", "En revisión", "Respuesta"]
  labels[index] = current.label
  return (
    <ol aria-label="Progreso de la solicitud" className="flex items-start gap-1 rounded-lg border bg-card p-4">
      {labels.map((label, i) => {
        const done = i < index
        const active = i === index
        const Icon = active ? current.Icon : undefined
        return (
          <li key={i} aria-current={active ? "step" : undefined} className="flex flex-1 flex-col items-center gap-2 text-center">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 items-center justify-center rounded-full border text-sm font-semibold",
                done && "border-primary bg-primary text-primary-foreground",
                active && TONE[current.tone],
                !done && !active && "border-border bg-background text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" /> : Icon ? <Icon className="size-4" /> : i + 1}
            </span>
            <span className={cn("text-sm", active ? cn("font-semibold", TEXT[current.tone]) : "text-muted-foreground")}>
              {label}
              {done && <span className="sr-only"> (completado)</span>}
              {active && <span className="sr-only"> (estado actual)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
