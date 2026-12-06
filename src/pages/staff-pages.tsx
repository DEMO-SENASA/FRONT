import { useParams } from "react-router"
import { StaffInbox } from "@/features/staff/components/staff-inbox"
import { StaffRequestDetail } from "@/features/staff/components/staff-request-detail"
import { PageHeader } from "./page-header"

export function StaffInboxPage() {
  return (
    <>
      <PageHeader title="Bandeja" description="Solicitudes por atender, con su plazo de respuesta." />
      <StaffInbox />
    </>
  )
}

export function StaffRequestPage() {
  const { id = "" } = useParams()
  return <StaffRequestDetail id={id} />
}
