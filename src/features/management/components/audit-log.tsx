import { useState } from "react"
import { useSearchParams } from "react-router"
import { errorMessage } from "@/features/auth/error-messages"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Input } from "@/shared/components/ui/input"
import { Label } from "@/shared/components/ui/label"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table"
import type { AuditOut } from "@/shared/api/types"
import { formatLimaDateTime } from "@/shared/lib/lima-time"
import { AUDIT_PAGE_SIZE } from "../api"
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS, describeChanges, shortId } from "../audit-format"
import { useAudit } from "../hooks"

const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

function Changes({ item }: { item: AuditOut }) {
  const lines = describeChanges(item.changes)
  if (lines.length === 0) return <span className="text-muted-foreground">Sin detalle</span>
  return (
    <ul className="space-y-0.5">
      {lines.map((l) => (
        <li key={l.field} title={l.full} className="break-words">
          {l.text}
        </li>
      ))}
    </ul>
  )
}

const entityText = (item: AuditOut) => {
  const label = AUDIT_ENTITY_LABELS[item.entity] ?? item.entity
  return item.entity_id ? `${label} · ${shortId(item.entity_id)}` : label
}

export function AuditLog() {
  const [params, setParams] = useSearchParams()
  const entity = params.get("entidad") ?? ""
  const action = params.get("accion") ?? ""
  const actor = params.get("actor") ?? ""
  const from = params.get("desde") ?? ""
  const to = params.get("hasta") ?? ""
  const page = Math.max(1, Number(params.get("pagina")) || 1)
  const [actorDraft, setActorDraft] = useState(actor)

  const set = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== "pagina") next.delete("pagina")
        return next
      },
      { replace: true },
    )

  const { data, isPending, isError, error } = useAudit({ entity, action, actor, from, to, page })
  const totalPages = data ? Math.max(1, Math.ceil(data.total / (data.size || AUDIT_PAGE_SIZE))) : 1

  return (
    <div className="space-y-4">
      <form
        role="search"
        aria-label="Filtros de auditoría"
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          set("actor", actorDraft.trim())
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="audit-entity">Entidad</Label>
          <select id="audit-entity" className={selectClass} value={entity} onChange={(e) => set("entidad", e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(AUDIT_ENTITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="audit-action">Acción</Label>
          <select id="audit-action" className={selectClass} value={action} onChange={(e) => set("accion", e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(AUDIT_ACTION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-48 space-y-1">
          <Label htmlFor="audit-actor">Quién</Label>
          <Input
            id="audit-actor"
            type="search"
            placeholder="Nombre o correo"
            value={actorDraft}
            onChange={(e) => setActorDraft(e.target.value)}
            onBlur={() => actorDraft.trim() !== actor && set("actor", actorDraft.trim())}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="audit-from">Desde</Label>
          <Input id="audit-from" type="date" value={from} max={to || undefined} onChange={(e) => set("desde", e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="audit-to">Hasta</Label>
          <Input id="audit-to" type="date" value={to} min={from || undefined} onChange={(e) => set("hasta", e.target.value)} />
        </div>
        <Button type="submit" variant="outline">
          Filtrar
        </Button>
      </form>

      {isError ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(error)}
        </p>
      ) : isPending ? (
        <div className="space-y-2" role="status" aria-label="Cargando auditoría">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">No hay registros con estos filtros.</Card>
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Quién</TableHead>
                  <TableHead>Acción</TableHead>
                  <TableHead>Entidad</TableHead>
                  <TableHead>Cambios</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="whitespace-nowrap align-top">{formatLimaDateTime(item.created_at)}</TableCell>
                    <TableCell className="align-top">{item.actor_label}</TableCell>
                    <TableCell className="align-top font-medium">{AUDIT_ACTION_LABELS[item.action] ?? item.action}</TableCell>
                    <TableCell className="align-top">{entityText(item)}</TableCell>
                    <TableCell className="whitespace-normal align-top text-sm">
                      <Changes item={item} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((item) => (
              <li key={item.id}>
                <Card className="space-y-1 p-4 text-sm">
                  <p className="font-medium">{AUDIT_ACTION_LABELS[item.action] ?? item.action}</p>
                  <p className="text-muted-foreground">
                    {formatLimaDateTime(item.created_at)} · {item.actor_label}
                  </p>
                  <p className="text-muted-foreground">{entityText(item)}</p>
                  <Changes item={item} />
                </Card>
              </li>
            ))}
          </ul>
          <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              {data.total} registros · Página {page} de {totalPages}
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => set("pagina", String(page - 1))}>
                Anterior
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => set("pagina", String(page + 1))}>
                Siguiente
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  )
}
