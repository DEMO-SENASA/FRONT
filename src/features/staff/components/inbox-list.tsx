import { Link, useNavigate } from "react-router"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { SERVICE_INFO, serviceLabel } from "@/features/catalog/services"
import { RequestStatusBadge } from "@/features/requests/components/request-status-badge"
import type { StaffRequestItemOut, StaffRequestPageOut } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table"
import { formatLimaDate, formatLimaRange, formatLimaShort, limaDateOf } from "@/shared/lib/lima-time"
import { cn } from "@/shared/lib/utils"
import { durationText } from "../due"
import type { InboxSort } from "../filters"
import { DueBadge } from "./due-badge"

type Props = {
  data: StaffRequestPageOut | undefined
  loading: boolean
  fetching: boolean
  error: unknown
  page: number
  onPage: (page: number) => void
  sort: InboxSort
  onSort: (sort: InboxSort) => void
}

const detailPath = (r: Pick<StaffRequestItemOut, "id">) => `/gestion/solicitudes/${r.id}`

/** Servicio (línea 1) y espacios (línea 2, si los hay). */
function serviceParts(r: StaffRequestItemOut): [string, string] {
  const spaces = r.items.length > 0 ? r.items.map((i) => i.space.name) : r.space ? [r.space.name] : []
  const detail = r.service === "HOSPEDAJE" ? `${r.requested_units} hab.` : spaces.join(" + ")
  const label = serviceLabel(r.service, r.items)
  return [label, detail === label ? "" : detail]
}
const serviceText = (r: StaffRequestItemOut) => serviceParts(r).filter(Boolean).join(" · ")

/** Fecha (línea 1) y horario o rango (línea 2). */
function whenParts(r: StaffRequestItemOut): [string, string] {
  if (r.check_in_date && r.check_out_date) return [formatLimaDate(r.check_in_date), `→ ${formatLimaDate(r.check_out_date)}`]
  const [day, ...rest] = formatLimaRange(r.start_at, r.end_at).split(", ")
  return [day ?? "", rest.join(", ")]
}
const whenText = (r: StaffRequestItemOut) => whenParts(r).filter(Boolean).join(" ")

const requesterName = (r: StaffRequestItemOut) => r.requester_name ?? "—"
const isExternal = (r: StaffRequestItemOut) => r.requester_type === "EXTERNO"
/** Entidad del solicitante; no se repite "Externo" (ya va como chip). */
const requesterEntity = (r: StaffRequestItemOut) => {
  const org = r.organization?.trim() ?? ""
  return org.toLowerCase() === "externo" ? "" : org
}

/** Fecha de creación (línea 1) y, si es de hoy, "hace N min" (línea 2). */
function receivedParts(r: StaffRequestItemOut, now: Date = new Date()): [string, string] {
  const created = new Date(r.created_at)
  const ago = Math.max(0, (now.getTime() - created.getTime()) / 60000)
  return [formatLimaShort(created), limaDateOf(created) === limaDateOf(now) ? `hace ${ago < 1 ? "menos de 1 min" : durationText(ago)}` : ""]
}

// Texto largo parte donde sea: la tabla es `table-fixed` y no debe desbordar con el menú lateral.
const cell = "whitespace-normal [overflow-wrap:anywhere] align-top"

function TwoLines({ top, bottom }: { top: string; bottom: string }) {
  return (
    <>
      <span className="block tabular-nums">{top}</span>
      {bottom && <span className="block text-xs text-muted-foreground tabular-nums">{bottom}</span>}
    </>
  )
}

function ExternalChip() {
  return (
    <Badge variant="outline" className="ml-1.5 h-auto px-1.5 py-0 align-middle text-[0.7rem] font-medium">
      Externo
    </Badge>
  )
}

function Requester({ r }: { r: StaffRequestItemOut }) {
  const entity = requesterEntity(r)
  return (
    <>
      <span className="block">
        {requesterName(r)}
        {isExternal(r) && <ExternalChip />}
      </span>
      {entity && <span className="block text-xs text-muted-foreground">{entity}</span>}
    </>
  )
}

/** Plazo y estado van primero: es lo que se escanea. La fila entera abre el detalle; el código sigue siendo el enlace accesible. */
function RequestTable({ items }: { items: StaffRequestItemOut[] }) {
  const navigate = useNavigate()
  return (
    <div role="region" aria-label="Tabla de solicitudes" tabIndex={0} className="hidden overflow-x-auto rounded-md border md:block">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-28">Código</TableHead>
            <TableHead className="w-40 pr-4">Plazo</TableHead>
            <TableHead className="w-32 pl-4">Estado</TableHead>
            <TableHead>Solicitante</TableHead>
            <TableHead>Servicio</TableHead>
            <TableHead>Fechas</TableHead>
            <TableHead className="w-32">Recibida</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((r) => {
            const [service, detail] = serviceParts(r)
            const [received, ago] = receivedParts(r)
            return (
              <TableRow
                key={r.id}
                className="cursor-pointer"
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest("a")) void navigate(detailPath(r))
                }}
              >
                <TableCell className={`${cell} font-medium`}>
                  <Link to={detailPath(r)} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
                    {r.code}
                  </Link>
                </TableCell>
                <TableCell className="pr-4 align-top">
                  <DueBadge item={r} stacked />
                </TableCell>
                <TableCell className="pl-4 align-top">
                  <RequestStatusBadge status={r.status} className="text-xs" />
                </TableCell>
                <TableCell className={cell}>
                  <Requester r={r} />
                </TableCell>
                <TableCell className={cell}>
                  <TwoLines top={service} bottom={detail} />
                </TableCell>
                <TableCell className={cell}>
                  <TwoLines top={whenParts(r)[0]} bottom={whenParts(r)[1]} />
                </TableCell>
                <TableCell className={cell}>
                  <TwoLines top={received} bottom={ago} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function RequestCards({ items }: { items: StaffRequestItemOut[] }) {
  return (
    <ul className="space-y-3 md:hidden">
      {items.map((r) => {
        const Icon = SERVICE_INFO[r.service].icon
        const entity = requesterEntity(r)
        const [received, ago] = receivedParts(r)
        return (
          <li key={r.id}>
            <Link to={detailPath(r)} className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="break-all font-heading font-semibold text-primary">{r.code}</p>
                <RequestStatusBadge status={r.status} className="text-xs" />
              </div>
              <p className="mt-1 flex items-center gap-2 text-sm">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                {serviceText(r)}
              </p>
              <p className="mt-1 text-sm">
                {requesterName(r)}
                {isExternal(r) && <ExternalChip />}
                {entity && <span className="text-muted-foreground"> · {entity}</span>}
              </p>
              <p className="mt-1 text-sm tabular-nums text-muted-foreground">{whenText(r)}</p>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">Recibida {[received, ago].filter(Boolean).join(" · ")}</p>
              <div className="mt-2">
                <DueBadge item={r} />
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Resultados de la bandeja: tabla en escritorio, tarjetas en móvil, con paginación. */
export function InboxList({ data, loading, fetching, error, page, onPage, sort, onSort }: Props) {
  if (loading) return <ListSkeleton label="Cargando solicitudes…" />
  if (error) return <FormAlert message={errorMessage(error)} />
  if (!data || data.items.length === 0) {
    return <p role="status" className="rounded-md border border-dashed py-10 text-center text-muted-foreground">No hay solicitudes con esos filtros.</p>
  }
  const pages = Math.max(1, Math.ceil(data.total / data.page_size))
  return (
    <div className={cn("space-y-4", fetching && "opacity-70")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{data.total === 1 ? "1 solicitud" : `${data.total} solicitudes`}</p>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Ordenar por
          <select
            value={sort}
            onChange={(e) => onSort(e.target.value as InboxSort)}
            className="min-h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="recent">Más recientes</option>
            <option value="due">Vencen antes</option>
          </select>
        </label>
      </div>
      <RequestTable items={data.items} />
      <RequestCards items={data.items} />
      {pages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page} de {pages}
          </span>
          <Button type="button" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Siguiente
          </Button>
        </nav>
      )}
    </div>
  )
}
