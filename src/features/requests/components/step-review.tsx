import { FormAlert } from "@/features/auth/components/form-fields"
import { CONSENT_TEXT } from "../schemas"
import { StepActions, SummaryList, type SummaryRow } from "./wizard-ui"

type Props = {
  rows: SummaryRow[]
  guest: boolean
  pending: boolean
  resubmit?: boolean
  serverError?: string | null
  onBack: () => void
  onSubmit: () => void
}

export function StepReview({ rows, guest, pending, resubmit, serverError, onBack, onSubmit }: Props) {
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <FormAlert message={serverError} />
      <p className="text-sm text-muted-foreground">Revisa los datos antes de enviar. Responderemos por correo en el plazo establecido.</p>
      <SummaryList rows={rows} />
      {guest && !resubmit && <p className="text-sm text-muted-foreground">{CONSENT_TEXT}</p>}
      <StepActions onBack={onBack} nextLabel={pending ? "Enviando…" : resubmit ? "Reenviar solicitud" : "Enviar solicitud"} pending={pending} />
    </form>
  )
}
