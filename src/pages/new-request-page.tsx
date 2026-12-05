import { RequestWizard } from "@/features/requests/components/request-wizard"
import { PageHeader } from "@/pages/page-header"

export function NewRequestPage() {
  return (
    <>
      <PageHeader title="Nueva solicitud" description="Completa los pasos para solicitar un espacio." />
      <div className="max-w-3xl">
        <RequestWizard mode="internal" />
      </div>
    </>
  )
}
