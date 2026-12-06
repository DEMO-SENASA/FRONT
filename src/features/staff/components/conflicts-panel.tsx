import { useSpaces } from "@/features/catalog/hooks"
import { RequestStatusBadge } from "@/features/requests/components/request-status-badge"
import type { StaffRequestDetailOut } from "@/shared/api/types"
import { formatLimaRange } from "@/shared/lib/lima-time"
import { Link } from "react-router"

const List = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <h3 className="text-sm font-semibold">{title}</h3>
    <ul className="divide-y rounded-md border bg-card">{children}</ul>
  </div>
)

/** Qué más compite por el mismo espacio y periodo: otras solicitudes, asignaciones y bloqueos. */
export function ConflictsPanel({ request }: { request: StaffRequestDetailOut }) {
  const { data: spaces = [] } = useSpaces()
  const { requests, assignments, blocks, free_room_ids, free_units } = request.conflicts
  const empty = requests.length + assignments.length + blocks.length === 0
  const free = free_room_ids != null ? `${free_room_ids.length} habitaciones libres` : free_units != null ? `${free_units} plazas libres` : null
  const spaceName = (code: string | null) => (code ? (spaces.find((s) => s.code === code)?.name ?? code) : "Todos los espacios")
  return (
    <div className="space-y-4">
      {free && <p className="text-sm">Disponibilidad en el periodo: <strong>{free}</strong>.</p>}
      {empty && <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">Sin conflictos: nada más ocupa este espacio en ese periodo.</p>}
      {requests.length > 0 && (
        <List title="Otras solicitudes en el mismo periodo">
          {requests.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <Link to={`/gestion/solicitudes/${c.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{c.code}</Link>
                <span className="block text-muted-foreground">
                  {formatLimaRange(c.start_at, c.end_at)}
                  {c.activity_type_label ? ` · ${c.activity_type_label}` : ""}
                  {c.priority != null ? ` · Prioridad ${c.priority}` : ""}
                </span>
              </div>
              <RequestStatusBadge status={c.status} className="text-xs" />
            </li>
          ))}
        </List>
      )}
      {assignments.length > 0 && (
        <List title="Espacios ya asignados">
          {assignments.map((a, i) => (
            <li key={`${a.request_id}-${i}`} className="px-4 py-3 text-sm">
              <span className="font-medium">{spaceName(a.space_code)}</span> · {a.request_code}
              <span className="block text-muted-foreground">{formatLimaRange(a.start_at, a.end_at)}</span>
            </li>
          ))}
        </List>
      )}
      {blocks.length > 0 && (
        <List title="Bloqueos">
          {blocks.map((b) => (
            <li key={b.id} className="px-4 py-3 text-sm">
              <span className="font-medium">{spaceName(b.space_code)}</span> · {b.reason}
              <span className="block text-muted-foreground">{formatLimaRange(b.start_at, b.end_at)}</span>
            </li>
          ))}
        </List>
      )}
    </div>
  )
}
