import { ChevronDown, ChevronRight } from "lucide-react"
import { useState } from "react"
import { SelectField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { SERVICE_INFO, SERVICES } from "@/features/catalog/services"
import type { Service, SpaceAdminOut } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table"
import { shortTime } from "../format"
import { useAdminSpaces } from "../hooks"
import { SpaceDialog } from "./space-dialog"

export function SpacesManager() {
  const { data, isPending, isError, error } = useAdminSpaces()
  const [editing, setEditing] = useState<SpaceAdminOut | null>(null)
  const [service, setService] = useState<Service | "">("")
  const [roomsOpen, setRoomsOpen] = useState(false)
  if (isPending) return <ListSkeleton label="Cargando espacios…" rows={6} />
  if (isError) return <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{errorMessage(error)}</p>
  const visible = data.filter((s) => !service || s.service === service)
  const rooms = visible.filter((s) => s.service === "HOSPEDAJE")
  const others = visible.filter((s) => s.service !== "HOSPEDAJE")
  // Con el filtro «Hospedaje» las habitaciones se muestran siempre; en «Todos» van agrupadas y plegadas.
  const showRooms = service === "HOSPEDAJE" || roomsOpen
  const row = (s: SpaceAdminOut) => (
    <TableRow key={s.id}>
      <TableCell className="font-medium">{s.code}</TableCell>
      <TableCell>{s.name}</TableCell>
      <TableCell>{SERVICE_INFO[s.service].label}</TableCell>
      <TableCell>{s.capacity ?? "Sin límite"}</TableCell>
      <TableCell className="whitespace-nowrap">{s.open_time && s.close_time ? `${shortTime(s.open_time)}–${shortTime(s.close_time)}` : "General"}</TableCell>
      <TableCell>{s.allow_external ? "Sí" : "No"}</TableCell>
      <TableCell>
        <Badge className={s.active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"}>{s.active ? "Activo" : "Inactivo"}</Badge>
      </TableCell>
      <TableCell>
        <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-0" aria-label={`Editar ${s.name}`} onClick={() => setEditing(s)}>Editar</Button>
      </TableCell>
    </TableRow>
  )
  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <SelectField label="Servicio" value={service} onChange={(e) => setService(e.target.value as Service | "")}>
          <option value="">Todos</option>
          {SERVICES.map((v) => (
            <option key={v} value={v}>{SERVICE_INFO[v].label}</option>
          ))}
        </SelectField>
      </div>
      {visible.length === 0 ? (
        <p role="status" className="rounded-md border border-dashed py-10 text-center text-muted-foreground">No hay espacios de este servicio.</p>
      ) : (
        <div role="region" aria-label="Tabla de espacios" tabIndex={0} className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Servicio</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>Horario</TableHead>
                <TableHead>Externos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {others.map(row)}
              {rooms.length > 0 && service !== "HOSPEDAJE" && (
                <TableRow>
                  <TableCell colSpan={8} className="p-0">
                    <button
                      type="button"
                      aria-expanded={roomsOpen}
                      onClick={() => setRoomsOpen((v) => !v)}
                      className="flex min-h-11 w-full items-center gap-2 px-2 text-left text-sm font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {roomsOpen ? <ChevronDown aria-hidden="true" className="size-4" /> : <ChevronRight aria-hidden="true" className="size-4" />}
                      Habitaciones ({rooms.length})
                      <span className="font-normal text-muted-foreground">{roomsOpen ? "Ocultar" : "Mostrar"}</span>
                    </button>
                  </TableCell>
                </TableRow>
              )}
              {showRooms && rooms.map(row)}
            </TableBody>
          </Table>
        </div>
      )}
      {editing && <SpaceDialog space={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
