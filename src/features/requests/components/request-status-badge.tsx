import type { RequestStatus } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { cn } from "@/shared/lib/utils"
import { STATUS_INFO } from "../status"

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const info = STATUS_INFO[status]
  return (
    <Badge variant="outline" className={cn("px-2.5 py-1 text-sm", info.className, className)}>
      {info.label}
    </Badge>
  )
}
