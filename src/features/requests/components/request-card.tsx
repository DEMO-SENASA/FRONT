import { Link } from "react-router"
import { SERVICE_INFO, serviceLabel } from "@/features/catalog/services"
import type { RequestSummaryOut } from "@/shared/api/types"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import { IN_PROGRESS } from "../status"
import { RequestStatusBadge } from "./request-status-badge"

/** Tarjeta de la lista: un enlace completo al detalle. */
export function RequestCard({ request: r, to }: { request: RequestSummaryOut; to: string }) {
  const info = SERVICE_INFO[r.service]
  const Icon = info.icon
  const lodging = r.service === "HOSPEDAJE" && r.check_in_date && r.check_out_date
  return (
    <li>
      <Link
        to={to}
        className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="break-all font-heading font-semibold text-primary">{r.code}</p>
            <p className="mt-1 flex items-center gap-2 text-sm">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span>
                {serviceLabel(r.service, r.items)}
                {!lodging && r.items.length > 0 ? ` · ${r.items.map((i) => i.space.name).join(" + ")}` : r.space && !lodging ? ` · ${r.space.name}` : ""}
              </span>
            </p>
          </div>
          <RequestStatusBadge status={r.status} />
        </div>
        <p className="mt-2 text-sm">{r.activity_name}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {lodging ? `${formatLimaDate(r.check_in_date!)} → ${formatLimaDate(r.check_out_date!)}` : formatLimaRange(r.start_at, r.end_at)}
        </p>
        {IN_PROGRESS.includes(r.status) && r.response_due_at && (
          <p className="mt-1 text-sm text-muted-foreground">Te responderemos a más tardar el {formatLimaDateTime(r.response_due_at)}</p>
        )}
      </Link>
    </li>
  )
}
