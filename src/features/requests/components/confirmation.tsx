import { useEffect, useRef, useState } from "react"
import { CheckCircle2, Copy } from "lucide-react"
import { Link } from "react-router"
import { itemText, serviceLabel } from "@/features/catalog/services"
import type { RequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import { CHECK_IN_TIME, CHECK_OUT_TIME } from "../schemas"
import { SummaryList, type SummaryRow } from "./wizard-ui"

type Props = { request: RequestDetailOut; guest: boolean; onNew: () => void }

export function Confirmation({ request, guest, onNew }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus(), [])
  const [copied, setCopied] = useState<"ok" | "error" | null>(null)
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(request.code)
      setCopied("ok")
    } catch {
      setCopied("error")
    }
  }
  const lodging = request.service === "HOSPEDAJE" && request.check_in_date && request.check_out_date
  const detailPath = guest ? `/consultar/${request.code}` : `/app/solicitudes/${request.id}`
  const rows: SummaryRow[] = [
    ["Servicio", !lodging && request.items.length > 0 ? request.items.map(itemText).join(" + ") : serviceLabel(request.service, request.items)],
    lodging
      ? ["Estadía", `${formatLimaDate(request.check_in_date!)}, ${CHECK_IN_TIME} → ${formatLimaDate(request.check_out_date!)}, ${CHECK_OUT_TIME}`]
      : ["Fecha y horario", formatLimaRange(request.start_at, request.end_at)],
    ["Actividad", request.activity_name],
    ["Estado", "Pendiente"],
  ]
  const due = request.response_due_at ? formatLimaDateTime(request.response_due_at) : null

  return (
    <section aria-labelledby="confirmacion" className="space-y-5">
      <div className="rounded-lg border border-success/40 bg-success-soft p-5 text-center">
        <CheckCircle2 aria-hidden="true" className="mx-auto mb-2 size-8 text-success" />
        <h2 id="confirmacion" ref={title} tabIndex={-1} className="text-xl font-semibold outline-none">
          Solicitud enviada
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">Tu código de solicitud es</p>
        <p className="mt-1 break-all font-heading text-4xl font-bold tracking-wide text-primary" aria-label={`Código ${request.code}`}>
          {request.code}
        </p>
        <Button type="button" variant="outline" className="mt-3 h-11 md:h-9" onClick={() => void copyCode()}>
          <Copy aria-hidden="true" /> Copiar código
        </Button>
        <p role="status" className="mt-2 min-h-5 text-sm">
          {copied === "ok" && "Código copiado."}
          {copied === "error" && "No pudimos copiarlo; selecciónalo y cópialo a mano."}
        </p>
      </div>
      <SummaryList rows={rows} />
      <section aria-labelledby="que-pasa-ahora" className="rounded-lg border bg-card p-4">
        <h3 id="que-pasa-ahora" className="mb-2 font-semibold">Qué pasa ahora</h3>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            {guest
              ? "Te enviamos un correo con el detalle y un enlace para hacer seguimiento."
              : "Te enviamos un correo con el detalle de tu solicitud."}
          </li>
          <li>El Área de Gestión revisará tu solicitud.</li>
          <li>{due ? `Te responderemos por correo a más tardar el ${due}.` : "Te responderemos por correo dentro del plazo establecido."}</li>
        </ol>
      </section>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link to={detailPath}>Ver mi solicitud</Link>
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={onNew}>
          Nueva solicitud
        </Button>
      </div>
    </section>
  )
}
