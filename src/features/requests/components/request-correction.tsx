import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { Button } from "@/shared/components/ui/button"
import type { RequestScope } from "../api"
import { useRequestDetail } from "../hooks"
import { RequestWizard } from "./request-wizard"

/** Pantalla de corrección: carga la solicitud y abre el asistente precargado; al reenviar vuelve al detalle. */
export function RequestCorrection({ scope, detailPath }: { scope: Exclude<RequestScope, { kind: "tracking" }>; detailPath: string }) {
  const navigate = useNavigate()
  const { data, error, isLoading } = useRequestDetail(scope)

  if (isLoading) return <p role="status" className="text-muted-foreground">Cargando solicitud…</p>
  if (error) return <FormAlert message={errorMessage(error)} />
  if (!data) return null
  if (!data.can_resubmit) {
    return (
      <div role="alert" className="max-w-xl space-y-3 rounded-md border bg-card p-5">
        <p>Esta solicitud ya no se puede corregir.</p>
        <Button asChild variant="outline">
          <Link to={detailPath}>Ver solicitud</Link>
        </Button>
      </div>
    )
  }
  return (
    <div className="max-w-3xl">
      <RequestWizard
        mode={scope.kind === "guest" ? "guest" : "internal"}
        edit={{
          request: data,
          scope,
          onDone: () => {
            toast.success("Solicitud reenviada")
            void navigate(detailPath)
          },
        }}
      />
    </div>
  )
}
