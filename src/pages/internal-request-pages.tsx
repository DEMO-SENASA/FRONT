import { useParams } from "react-router"
import { RequestCorrection } from "@/features/requests/components/request-correction"
import { RequestDetailLoader } from "@/features/requests/components/request-detail-loader"

export function InternalRequestPage() {
  const { id = "" } = useParams()
  return <RequestDetailLoader scope={{ kind: "internal", id }} correctPath={`/app/solicitudes/${id}/corregir`} backTo={{ to: "/app", label: "Mis solicitudes" }} />
}

export function InternalCorrectionPage() {
  const { id = "" } = useParams()
  return <RequestCorrection scope={{ kind: "internal", id }} detailPath={`/app/solicitudes/${id}`} />
}
