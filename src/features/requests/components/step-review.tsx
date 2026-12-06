import { FormAlert } from "@/features/auth/components/form-fields"
import { CONSENT_TEXT } from "../schemas"
import type { ReviewSection } from "../summary"
import type { WizardStepId } from "../errors"
import { Button } from "@/shared/components/ui/button"
import { StepActions, SummaryList } from "./wizard-ui"

type Props = {
  sections: ReviewSection[]
  /** Pasos a los que se puede volver (en una corrección de invitado no hay paso "Solicitante"). */
  editable: WizardStepId[]
  onEdit: (step: WizardStepId) => void
  guest: boolean
  pending: boolean
  resubmit?: boolean
  serverError?: string | null
  onBack: () => void
  onSubmit: () => void
}

export function StepReview({ sections, editable, onEdit, guest, pending, resubmit, serverError, onBack, onSubmit }: Props) {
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
      {sections.map((section) => (
        <section key={section.step} aria-labelledby={`review-${section.step}`} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h3 id={`review-${section.step}`} className="font-semibold">{section.title}</h3>
            {editable.includes(section.step) && (
              <Button type="button" variant="link" className="min-h-11 px-2 md:min-h-8" aria-label={`Editar ${section.title}`} onClick={() => onEdit(section.step)}>
                Editar
              </Button>
            )}
          </div>
          <SummaryList rows={section.rows} />
        </section>
      ))}
      {guest && !resubmit && <p className="text-sm text-muted-foreground">{CONSENT_TEXT}</p>}
      <StepActions onBack={onBack} nextLabel={pending ? "Enviando…" : resubmit ? "Reenviar solicitud" : "Enviar solicitud"} pending={pending} />
    </form>
  )
}
