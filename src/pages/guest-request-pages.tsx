import { Link, useParams } from "react-router"
import { useUrlToken } from "@/shared/hooks/use-url-token"
import { useGuestSession } from "@/features/guest/hooks"
import { RequestCorrection } from "@/features/requests/components/request-correction"
import { RequestDetailLoader } from "@/features/requests/components/request-detail-loader"
import { Button } from "@/shared/components/ui/button"

function NeedsVerification() {
  return (
    <div role="alert" className="max-w-xl space-y-3 rounded-md border bg-card p-5">
      <p className="font-semibold">Verifica tu correo para ver tu solicitud.</p>
      <Button asChild>
        <Link to="/consultar">Verificar mi correo</Link>
      </Button>
    </div>
  )
}

/** Detalle de un invitado con sesión verificada. */
export function GuestRequestPage() {
  const { code = "" } = useParams()
  const { data: session, isPending } = useGuestSession()
  if (isPending) return <p role="status" className="text-muted-foreground">Cargando…</p>
  if (!session) return <NeedsVerification />
  return <RequestDetailLoader scope={{ kind: "guest", code }} correctPath={`/consultar/${code}/corregir`} backTo={{ to: "/consultar", label: "Tus solicitudes" }} />
}

export function GuestCorrectionPage() {
  const { code = "" } = useParams()
  const { data: session, isPending } = useGuestSession()
  if (isPending) return <p role="status" className="text-muted-foreground">Cargando…</p>
  if (!session) return <NeedsVerification />
  return <RequestCorrection scope={{ kind: "guest", code }} detailPath={`/consultar/${code}`} />
}

/** Seguimiento por enlace del correo: solo ver y cancelar con el token. */
export function TrackingPage() {
  const { code = "" } = useParams()
  const token = useUrlToken("t") ?? ""
  return (
    <RequestDetailLoader
      scope={{ kind: "tracking", code, token }}
      enabled={!!token}
      correctPath={null}
      backTo={{ to: "/consultar", label: "Consultar mis solicitudes" }}
    />
  )
}
