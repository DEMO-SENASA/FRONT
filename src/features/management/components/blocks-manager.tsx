import { useState } from "react"
import { errorMessage } from "@/features/auth/error-messages"
import { useSpaces } from "@/features/catalog/hooks"
import type { BlockOut, BlockResultOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table"
import { formatLimaDateTime } from "@/shared/lib/lima-time"
import { useBlocks } from "../hooks"
import { BlockDialog, DeleteBlockDialog } from "./block-dialog"

export function BlocksManager() {
  const { data, isPending, isError, error } = useBlocks()
  const { data: spaces = [] } = useSpaces()
  const [editing, setEditing] = useState<BlockOut | "new" | null>(null)
  const [deleting, setDeleting] = useState<BlockOut | null>(null)
  const [saved, setSaved] = useState<BlockResultOut | null>(null)
  const spaceName = (id: string | null) => (id ? (spaces.find((s) => s.id === id)?.name ?? "Espacio") : "Todos los espacios")

  return (
    <div className="space-y-4">
      {/* Con la lista vacía el botón vive en el estado vacío. */}
      {data && data.length > 0 && <Button type="button" onClick={() => setEditing("new")}>Nuevo bloqueo</Button>}

      {saved && (
        <div role="status" className="rounded-md border border-info/40 bg-info-soft p-3 text-sm">
          <p className="font-medium">Bloqueo guardado.</p>
          {saved.affected_requests.length ? (
            <p>
              Solicitudes afectadas ({saved.affected_requests.length}): {saved.affected_requests.join(", ")}. Revísalas desde la bandeja para reprogramarlas o cancelarlas.
            </p>
          ) : (
            <p>Ninguna reserva aprobada queda afectada.</p>
          )}
        </div>
      )}

      {isPending ? (
        <ListSkeleton label="Cargando bloqueos…" />
      ) : isError ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{errorMessage(error)}</p>
      ) : data.length === 0 ? (
        <div role="status" className="space-y-3 rounded-md border border-dashed py-10 text-center">
          <p className="font-medium">No hay bloqueos registrados.</p>
          <p className="text-sm text-muted-foreground">Un bloqueo cierra un espacio por mantenimiento u otro motivo y evita nuevas reservas en ese periodo.</p>
          <Button type="button" onClick={() => setEditing("new")}>Nuevo bloqueo</Button>
        </div>
      ) : (
        <div role="region" aria-label="Tabla de bloqueos" tabIndex={0} className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Espacio</TableHead>
                <TableHead>Desde</TableHead>
                <TableHead>Hasta</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{spaceName(b.space_id)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatLimaDateTime(b.start_at)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatLimaDateTime(b.end_at)}</TableCell>
                  <TableCell>{b.reason}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" aria-label={`Editar bloqueo: ${b.reason}`} onClick={() => setEditing(b)}>Editar</Button>
                      <Button type="button" variant="outline" size="sm" aria-label={`Eliminar bloqueo: ${b.reason}`} onClick={() => setDeleting(b)}>Eliminar</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {editing && (
        <BlockDialog
          block={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(result) => {
            setSaved(result)
            setEditing(null)
          }}
        />
      )}
      {deleting && <DeleteBlockDialog block={deleting} onClose={() => setDeleting(null)} />}
    </div>
  )
}
