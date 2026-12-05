import { useEffect, useRef } from "react"
import { CheckCircle2 } from "lucide-react"
import { Link } from "react-router"
import { SERVICE_INFO } from "@/features/catalog/services"
import type { RequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { formatLimaDate, formatLimaDateTime, formatLimaRange } from "@/shared/lib/lima-time"
import { CHECK_IN_TIME, CHECK_OUT_TIME } from "../schemas"
import { SummaryList, type SummaryRow } from "./wizard-ui"

type Props = { request: RequestDetailOut; guest: boolean; onNew: () => void }

export function Confirmation({ request, guest, onNew }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus(), [])
  const lodging = request.service === "HOSPEDAJE" && request.check_in_date && request.check_out_date
  const rows: SummaryRow[] = [
    ["Servicio", request.space && !lodging ? request.space.name : SERVICE_INFO[request.service].label],
    lodging
      ? ["Estadía", `${formatLimaDate(request.check_in_date!)}, ${CHECK_IN_TIME} → ${formatLimaDate(request.check_out_date!)}, ${CHECK_OUT_TIME}`]
      : ["Fecha y horario", formatLimaRange(request.start_at, request.end_at)],
    ["Actividad", request.activity_name],
    ["Estado", "Pendiente"],
  ]
  if (request.response_due_at) rows.push(["Plazo de respuesta", `Hasta el ${formatLimaDateTime(request.response_due_at)}`])

  return (
    <section aria-labelledby="confirmacion" className="space-y-5">
      <div className="rounded-lg border border-success/40 bg-success-soft p-5 text-center">
        <CheckCircle2 aria-hidden="true" className="mx-auto mb-2 size-8 text-success" />
        <h2 id="confirmacion" ref={title} tabIndex={-1} className="text-xl font-semibold outline-none">
          Solicitud enviada
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">Tu código de solicitud es</p>
        <p className="mt-1 break-all font-heading text-3xl font-bold tracking-wide text-primary" aria-label={`Código ${request.code}`}>
          {request.code}
        </p>
      </div>
      <SummaryList rows={rows} />
      <p role="status" className="text-sm">
        {guest
          ? "Te enviamos un correo con el detalle y un enlace para hacer seguimiento."
          : "Te enviamos un correo con el detalle de tu solicitud."}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link to={guest ? "/consultar" : "/app"}>Ver mis solicitudes</Link>
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={onNew}>
          Nueva solicitud
        </Button>
      </div>
    </section>
  )
}
