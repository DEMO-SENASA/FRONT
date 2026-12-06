import { useEffect, useRef, useState } from "react"
import { SelectField, TextField } from "@/features/auth/components/form-fields"
import { SERVICE_INFO, SERVICES } from "@/features/catalog/services"
import { useSpaces } from "@/features/catalog/hooks"
import { STATUS_INFO, STATUSES } from "@/features/requests/status"
import type { RequesterType, RequestStatus, Service } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Label } from "@/shared/components/ui/label"
import { emptyFilters, type InboxFilters } from "../filters"

type Props = { filters: InboxFilters; onChange: (patch: Partial<InboxFilters>) => void }

const MANY = "__many"

export function InboxFiltersBar({ filters, onChange }: Props) {
  const { data: spaces = [] } = useSpaces()
  const [search, setSearch] = useState(filters.q)
  const [committed, setCommitted] = useState(filters.q)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // Si la URL cambia por otro medio (limpiar filtros, volver atrás), el campo la sigue.
  if (filters.q !== committed) {
    setCommitted(filters.q)
    setSearch(filters.q)
  }

  // La búsqueda escrita se aplica tras una breve pausa para no consultar en cada tecla.
  function type(value: string) {
    setSearch(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setCommitted(value.trim())
      onChange({ q: value.trim() })
    }, 300)
  }

  const spaceOptions = spaces.filter((s) => !filters.service || s.service === filters.service)
  const statusValue = filters.statuses.length > 1 ? MANY : (filters.statuses[0] ?? "")
  const [open, setOpen] = useState(false)
  const activeCount = [filters.statuses.length > 0, filters.service, filters.spaceId, filters.from, filters.to, filters.requesterType, filters.overdue].filter(Boolean).length
  const dirty = JSON.stringify({ ...filters, page: 1 }) !== JSON.stringify(emptyFilters)

  return (
    <form role="search" aria-label="Filtros de la bandeja" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
      <TextField label="Buscar" type="search" placeholder="Código, solicitante o actividad" value={search} onChange={(e) => type(e.target.value)} />
      <Button type="button" variant="outline" className="md:hidden" aria-expanded={open} aria-controls="inbox-more-filters" onClick={() => setOpen((v) => !v)}>
        Filtros ({activeCount})
      </Button>
      <div id="inbox-more-filters" className={open ? "contents" : "hidden md:contents"}>
      <SelectField label="Estado" value={statusValue} onChange={(e) => onChange({ statuses: e.target.value ? [e.target.value as RequestStatus] : [] })}>
        <option value="">Todos</option>
        {filters.statuses.length > 1 && <option value={MANY}>Varios (te toca)</option>}
        {STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_INFO[s].label}</option>
        ))}
      </SelectField>
      <SelectField label="Servicio" value={filters.service} onChange={(e) => onChange({ service: e.target.value as Service | "", spaceId: "" })}>
        <option value="">Todos</option>
        {SERVICES.map((s) => (
          <option key={s} value={s}>{SERVICE_INFO[s].label}</option>
        ))}
      </SelectField>
      <SelectField label="Espacio" value={filters.spaceId} onChange={(e) => onChange({ spaceId: e.target.value })}>
        <option value="">Todos</option>
        {spaceOptions.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </SelectField>
      <TextField label="Desde" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => onChange({ from: e.target.value })} />
      <TextField label="Hasta" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => onChange({ to: e.target.value })} />
      <SelectField label="Tipo de solicitante" value={filters.requesterType} onChange={(e) => onChange({ requesterType: e.target.value as RequesterType | "" })}>
        <option value="">Todos</option>
        <option value="INTERNO">Interno (SENASA)</option>
        <option value="EXTERNO">Externo</option>
      </SelectField>
      <div className="flex flex-wrap items-end gap-4 pb-1">
        <div className="flex items-center gap-2">
          <Checkbox id="inbox-overdue" checked={filters.overdue} onCheckedChange={(v) => onChange({ overdue: v === true })} />
          <Label htmlFor="inbox-overdue">Solo vencidas</Label>
        </div>
        {dirty && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...emptyFilters })}>
            Limpiar filtros
          </Button>
        )}
      </div>
      </div>
    </form>
  )
}
