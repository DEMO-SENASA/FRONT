import { Clock } from "lucide-react"
import type { StaffRequestItemOut } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { cn } from "@/shared/lib/utils"
import { DUE_CLASSES, dueInfo } from "../due"

/** Semáforo del plazo: el color siempre va acompañado de texto. */
export function DueBadge({ item, stacked = false }: { item: Pick<StaffRequestItemOut, "status" | "is_overdue" | "minutes_to_due">; stacked?: boolean }) {
  const info = dueInfo(item)
  if (!info) return <span className="text-sm text-muted-foreground">—</span>
  if (stacked) {
    // Dos líneas para no chocar con la columna vecina; icono y texto siempre juntos.
    return (
      <Badge variant="outline" data-level={info.level} className={cn("h-auto items-start gap-1 rounded-lg px-2 py-1 whitespace-normal", DUE_CLASSES[info.level])}>
        <Clock aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
        <span className="tabular-nums">
          <span className="block font-medium">{info.title} </span>
          <span className="block">{info.amount}</span>
        </span>
      </Badge>
    )
  }
  return (
    <Badge variant="outline" data-level={info.level} className={cn("gap-1 px-2 py-0.5 whitespace-nowrap", DUE_CLASSES[info.level])}>
      <Clock aria-hidden="true" className="size-3" />
      {info.text}
    </Badge>
  )
}
