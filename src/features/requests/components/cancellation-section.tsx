import { CalendarX, Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import type { RequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import type { RequestScope } from "../api"
import { CancelRequestDialog, type TooLateDetails } from "./cancel-request-dialog"

const SUBJECT_PREFIX = "Cancelación extraordinaria – "

/** Enlace `mailto:` con asunto y cuerpo prellenados en español. */
function extraordinaryMailto(r: RequestDetailOut, email: string): string {
  const spaces = r.items.map((i) => i.space.name).join(", ") || r.space?.name || ""
  const when = r.start_at && r.end_at ? formatLimaRange(r.start_at, r.end_at) : `${r.check_in_date ?? ""} – ${r.check_out_date ?? ""}`
  const lines = [
    "Hola, solicito la cancelación extraordinaria de la siguiente reserva:",
    "",
    `Código: ${r.code}`,
    `Espacio(s): ${spaces}`,
    `Fecha y horario: ${when}`,
    ...(r.requester?.name ? [`Solicitante: ${r.requester.name}`] : []),
    "Motivo: ",
  ]
  return `mailto:${email}?subject=${encodeURIComponent(SUBJECT_PREFIX + r.code)}&body=${encodeURIComponent(lines.join("\n"))}`
}

function TooLateCallout({ request, deadline, email }: { request: RequestDetailOut; deadline: string | null; email: string | null }) {
  async function copy() {
    if (!email) return
    try {
      await navigator.clipboard.writeText(email)
      toast.success("Correo copiado.")
    } catch {
      toast.error("No se pudo copiar. Selecciona el correo y cópialo a mano.")
    }
  }
  return (
    <div role="status" className="flex gap-3 rounded-md border border-warning/40 bg-warning-soft p-4 text-sm">
      <CalendarX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
      <div className="min-w-0 space-y-3">
        <p className="font-semibold">El plazo para cancelar ya venció</p>
        <p>
          {deadline ? `Venció el ${formatLimaDateTime(deadline)}. ` : ""}
          {email ? (
            <>
              Si necesitas cancelar, envía una solicitud de cancelación extraordinaria a <strong className="break-all">{email}</strong>.
            </>
          ) : (
            "Si necesitas cancelar, comunícate con el Área de Gestión de SENASA."
          )}
        </p>
        {email && (
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <a href={extraordinaryMailto(request, email)}>Escribir correo</a>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void copy()}>
              <Copy aria-hidden="true" /> Copiar correo
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

type Props = { request: RequestDetailOut; scope: RequestScope }

/** Cancelación para el solicitante: botón dentro de plazo; fuera de plazo, cómo pedir una cancelación extraordinaria. */
export function CancellationSection({ request: r, scope }: Props) {
  const [open, setOpen] = useState(false)
  const [late, setLate] = useState<TooLateDetails | null>(null)

  if (r.anonymized) return null
  if (r.cancel_blocked === "TOO_LATE" || late) {
    return (
      <div className="border-t pt-4">
        <TooLateCallout
          request={r}
          deadline={r.cancel_deadline ?? late?.cancel_deadline ?? null}
          email={r.extraordinary_cancel_email ?? late?.extraordinary_cancel_email ?? null}
        />
      </div>
    )
  }
  if (!r.can_cancel) return null
  return (
    <div className="space-y-2 border-t pt-4">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Cancelar solicitud
      </Button>
      {r.cancel_deadline && <p className="text-sm text-muted-foreground">Puedes cancelar hasta el {formatLimaDateTime(r.cancel_deadline)}.</p>}
      <CancelRequestDialog scope={scope} code={r.code} status={r.status} open={open} onOpenChange={setOpen} onTooLate={setLate} />
    </div>
  )
}
