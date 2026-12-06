import { useMe, hasRole } from "@/features/auth/hooks"
import { STATUS_INFO } from "@/features/requests/status"
import type { RequestStatus } from "@/shared/api/types"
import { cn } from "@/shared/lib/utils"
import { useCounters } from "../hooks"
import { mineStatuses, type InboxFilters } from "../filters"

type Props = { filters: InboxFilters; onChange: (patch: Partial<InboxFilters>) => void }

const IN_PROCESS: RequestStatus[] = ["PENDIENTE", "EN_REVISION", "OBSERVADA", "DERIVADA"]
const FINAL: RequestStatus[] = ["APROBADA", "RECHAZADA", "CANCELADA"]

const tileSmall = "min-h-11 rounded-md border border-transparent bg-muted/50 px-3 py-1 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
const tile = "rounded-lg border bg-card px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"

/** Contadores por estado, vencidas y "te toca"; cada uno filtra la bandeja. */
export function InboxCounters({ filters, onChange }: Props) {
  const { data } = useCounters()
  const { data: me } = useMe()
  if (!data) return null
  const mine = mineStatuses({ revisor: hasRole(me, "REVISOR"), aprobador: hasRole(me, "APROBADOR"), admin: hasRole(me, "ADMIN") })
  const only = (status: RequestStatus) => filters.statuses.length === 1 && filters.statuses[0] === status
  const isMine = mine.length > 0 && filters.statuses.length === mine.length && mine.every((s) => filters.statuses.includes(s))
  const statusButton = (s: RequestStatus, small: boolean) => (
    <button key={s} type="button" aria-pressed={only(s)} className={cn(small ? tileSmall : tile, only(s) && "bg-accent")} onClick={() => onChange({ statuses: only(s) ? [] : [s] })}>
      <span className={cn("block font-semibold", small ? "text-lg" : "text-2xl")}>{data.by_status[s] ?? 0}</span>
      <span className="text-sm text-muted-foreground">{STATUS_INFO[s].label}</span>
    </button>
  )
  return (
    <section aria-label="Resumen de solicitudes" className="space-y-2">
      <div role="group" aria-label="Urgentes" className="grid grid-cols-2 gap-3">
        {mine.length > 0 && (
          <button type="button" aria-pressed={isMine} className={cn(tile, "border-primary/60 px-4 py-3", isMine && "bg-accent")} onClick={() => onChange({ statuses: isMine ? [] : mine, overdue: false })}>
            <span className="block text-3xl font-bold">{data.mine_to_act}</span>
            <span className="text-base font-medium">Te toca</span>
          </button>
        )}
        <button type="button" aria-pressed={filters.overdue} className={cn(tile, "border-danger/50 px-4 py-3", filters.overdue && "bg-danger-soft")} onClick={() => onChange({ overdue: !filters.overdue })}>
          <span className="block text-3xl font-bold text-danger">{data.overdue}</span>
          <span className="text-base font-medium">Vencidas</span>
        </button>
      </div>
      <div role="group" aria-label="En trámite" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {IN_PROCESS.map((s) => statusButton(s, false))}
      </div>
      <div role="group" aria-label="Finalizadas" className="grid grid-cols-3 gap-2">
        {FINAL.map((s) => statusButton(s, true))}
      </div>
    </section>
  )
}
