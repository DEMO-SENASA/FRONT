import { Link } from "react-router"
import { FormAlert } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/ui/button"
import type { RequestScope } from "../api"
import { useRequestDetail } from "../hooks"
import { RequestDetailView } from "./request-detail-view"

type Props = { scope: RequestScope; correctPath: string | null; backTo: { to: string; label: string }; enabled?: boolean }

/** Carga el detalle de una solicitud y muestra carga, "no encontrada" o el detalle. */
export function RequestDetailLoader({ scope, correctPath, backTo, enabled = true }: Props) {
  const { data, error, isLoading } = useRequestDetail(scope, enabled)
  const notFound = !enabled || (error instanceof ApiError && (error.status === 404 || error.code === "REQUEST_NOT_FOUND"))

  return (
    <div className="max-w-3xl space-y-4">
      <Button asChild variant="link" className="h-auto p-0">
        <Link to={backTo.to}>← {backTo.label}</Link>
      </Button>
      {isLoading && enabled && <p role="status" className="text-muted-foreground">Cargando solicitud…</p>}
      {notFound && (
        <div role="alert" className="space-y-3 rounded-md border bg-card p-5">
          <p className="font-semibold">
            {scope.kind === "tracking" ? "El enlace no es válido o ya venció." : "No encontramos esa solicitud."}
          </p>
          <Button asChild variant="outline">
            <Link to={backTo.to}>{backTo.label}</Link>
          </Button>
        </div>
      )}
      {error && !notFound && <FormAlert message={errorMessage(error)} />}
      {data && <RequestDetailView request={data} scope={scope} correctPath={correctPath} />}
    </div>
  )
}
