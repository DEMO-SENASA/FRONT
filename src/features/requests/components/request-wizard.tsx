import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { useMe } from "@/features/auth/hooks"
import { useGuestSession } from "@/features/guest/hooks"
import { useActivityTypes, useSpaces } from "@/features/catalog/hooks"
import { groupByService, isService } from "@/features/catalog/services"
import type { RequestDetailOut, Service } from "@/shared/api/types"
import { requestErrorMessage, stepForError, type WizardStepId } from "../errors"
import type { RequestScope } from "../api"
import { useCreateRequest, useResubmitRequest } from "../hooks"
import { wizardDataFromRequest } from "../initial"
import { buildPayload, type WizardData } from "../payload"
import { reviewRows } from "../summary"
import { emptySchedule } from "../schedule"
import { emptyActivity, emptyRequester, HOURLY_SERVICES } from "../schemas"
import { Confirmation } from "./confirmation"
import { StepActivity } from "./step-activity"
import { StepGuestRequester, StepInternalRequester } from "./step-requester"
import { StepReview } from "./step-review"
import { StepSchedule } from "./step-schedule"
import { StepService } from "./step-service"
import { Stepper } from "./wizard-ui"

const STEPS: { id: WizardStepId; label: string; title: string }[] = [
  { id: "service", label: "Servicio", title: "Elige el servicio" },
  { id: "schedule", label: "Fecha y horario", title: "Fecha y horario" },
  { id: "activity", label: "Actividad", title: "Datos de la actividad" },
  { id: "requester", label: "Solicitante", title: "Datos del solicitante" },
  { id: "review", label: "Revisión", title: "Revisa y envía" },
]

const initialData = (service: Service | null): WizardData => ({
  service,
  schedule: { ...emptySchedule },
  activity: { ...emptyActivity },
  requester: { ...emptyRequester },
  orgUnitId: "",
})

/** Corrección de una solicitud OBSERVADA: el servicio queda fijo y el invitado no vuelve a dar sus datos de contacto. */
export type WizardEdit = { request: RequestDetailOut; scope: RequestScope; onDone: (request: RequestDetailOut) => void }

const NO_SCOPE: RequestScope = { kind: "internal", id: "" }

/** Asistente de solicitud en 5 pasos, para personal interno o invitados. El estado se conserva al ir y volver. */
export function RequestWizard({ mode, edit }: { mode: "internal" | "guest"; edit?: WizardEdit }) {
  const guest = mode === "guest"
  const steps = edit ? STEPS.filter((s) => s.id !== "service" && !(guest && s.id === "requester")) : STEPS
  const [params] = useSearchParams()
  const preset = params.get("servicio")
  const [data, setData] = useState<WizardData>(() =>
    edit ? wizardDataFromRequest(edit.request) : initialData(isService(preset) ? preset : null),
  )
  const [step, setStep] = useState(0)
  const [stepError, setStepError] = useState<{ step: WizardStepId; message: string } | null>(null)
  const [created, setCreated] = useState<RequestDetailOut | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  const spaces = useSpaces(guest ? "external" : undefined)
  const types = useActivityTypes(data.service ?? undefined)
  const me = useMe()
  const session = useGuestSession()
  const create = useCreateRequest(mode)
  const resubmit = useResubmitRequest(edit?.scope ?? NO_SCOPE)
  const pending = edit ? resubmit.isPending : create.isPending

  // Al cambiar de paso el foco pasa al título para lectores de pantalla y teclado.
  useEffect(() => {
    if (firstRender.current) firstRender.current = false
    else titleRef.current?.focus()
  }, [step, created])

  const groups = groupByService(spaces.data ?? [])
  const space = data.service ? spaces.data?.find((s) => s.service === data.service) : undefined
  const id = steps[step]!.id
  const serverError = stepError?.step === id ? stepError.message : null

  const patch = (changes: Partial<WizardData>) => setData((d) => ({ ...d, ...changes }))
  const go = (to: number) => {
    setStepError(null)
    setStep(to)
  }
  const next = () => go(step + 1)
  const back = () => go(step - 1)

  function chooseService(service: Service) {
    // Cambiar de servicio invalida horario y actividad, pero conserva los datos del solicitante.
    if (service !== data.service) patch({ service, schedule: { ...emptySchedule }, activity: { ...emptyActivity } })
    next()
  }

  async function submit() {
    if (!data.service) return
    try {
      if (edit) edit.onDone(await resubmit.mutateAsync(buildPayload(data, space, mode, true)))
      else setCreated(await create.mutateAsync(buildPayload(data, space, mode)))
    } catch (error) {
      const target = stepForError(error)
      setStepError({ step: target, message: requestErrorMessage(error) })
      setStep(Math.max(0, steps.findIndex((s) => s.id === target)))
    }
  }

  function reset() {
    setData(initialData(null))
    setCreated(null)
    setStepError(null)
    create.reset()
    setStep(0)
  }

  if (created) return <Confirmation request={created} guest={guest} onNew={reset} />

  const typeLabel = types.data?.find((t) => t.code === data.activity.activity_type)?.label ?? data.activity.activity_type
  const applicant = guest
    ? { name: data.requester.full_name, email: session.data?.email ?? "", extra: `${data.requester.doc_type} ${data.requester.doc_number}` }
    : { name: me.data?.full_name ?? "", email: me.data?.email ?? "" }

  return (
    <div>
      {edit && (
        <div role="note" className="mb-5 space-y-1 rounded-md border border-warning/40 bg-warning-soft p-4 text-sm">
          <p className="font-semibold">Corrigiendo la solicitud {edit.request.code}</p>
          {edit.request.decision_reason && <p>Observación: {edit.request.decision_reason}</p>}
          {edit.request.service === "HOSPEDAJE" && <p>Por seguridad, vuelve a ingresar el documento de cada huésped.</p>}
        </div>
      )}
      <Stepper steps={steps.map((s) => s.label)} current={step} />
      <h2 ref={titleRef} tabIndex={-1} className="mb-4 text-xl font-semibold outline-none">
        {steps[step]!.title}
      </h2>
      {id === "service" && (
        <StepService
          groups={groups}
          loading={spaces.isLoading}
          loadError={spaces.isError}
          value={data.service}
          serverError={serverError}
          onNext={chooseService}
        />
      )}
      {id === "schedule" && data.service && (
        <StepSchedule
          service={data.service}
          space={space}
          value={data.schedule}
          serverError={serverError}
          onBack={step > 0 ? back : undefined}
          onNext={(schedule) => {
            patch({ schedule })
            next()
          }}
        />
      )}
      {id === "activity" && data.service && (
        <StepActivity
          service={data.service}
          space={space}
          rooms={HOURLY_SERVICES.includes(data.service) ? 0 : Number(data.schedule.units) || 1}
          value={data.activity}
          serverError={serverError}
          onBack={back}
          onNext={(activity) => {
            patch({ activity })
            next()
          }}
        />
      )}
      {id === "requester" &&
        (guest ? (
          <StepGuestRequester
            email={session.data?.email ?? ""}
            value={data.requester}
            serverError={serverError}
            onBack={back}
            onNext={(requester) => {
              patch({ requester })
              next()
            }}
          />
        ) : (
          <StepInternalRequester
            me={me.data}
            orgUnitId={data.orgUnitId}
            serverError={serverError}
            onBack={back}
            onNext={(orgUnitId) => {
              patch({ orgUnitId })
              next()
            }}
          />
        ))}
      {id === "review" && (
        <StepReview
          rows={reviewRows(data, space, typeLabel, applicant)}
          guest={guest}
          pending={pending}
          resubmit={!!edit}
          serverError={serverError}
          onBack={back}
          onSubmit={() => void submit()}
        />
      )}
    </div>
  )
}
