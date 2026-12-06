import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { useMe } from "@/features/auth/hooks"
import { useGuestSession } from "@/features/guest/hooks"
import { useActivityTypes, useParkingCapacity, useSpaces } from "@/features/catalog/hooks"
import { groupByService, groupsForAudience, isKitchenService, isService, kitchenSpaces } from "@/features/catalog/services"
import type { RequestDetailOut, Service, SpaceOut } from "@/shared/api/types"
import { requestErrorMessage, stepForError, type WizardStepId } from "../errors"
import type { RequestScope } from "../api"
import { useCreateRequest, useResubmitRequest } from "../hooks"
import { wizardDataFromRequest } from "../initial"
import { buildPayload, effectiveService, type WizardData } from "../payload"
import { reviewSections } from "../summary"
import { emptySchedule } from "../schedule"
import { activitySchema, emptyActivity, emptyRequester, WITH_ATTENDEES } from "../schemas"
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
  schedule: { ...emptySchedule, kitchen: service === "COMEDOR" ? "COMEDOR" : "COCINA" },
  activity: { ...emptyActivity },
  requester: { ...emptyRequester },
  orgUnitId: "",
})

/** Espacios que pide la solicitud: los de cocina/comedor según la elección; en otro caso, el del servicio. */
function selectedSpaces(data: WizardData, catalog: SpaceOut[]): SpaceOut[] {
  if (isKitchenService(data.service)) return kitchenSpaces(catalog, data.schedule.kitchen)
  const space = data.service ? catalog.find((s) => s.service === data.service) : undefined
  return space ? [space] : []
}

/** Espacio que limita el aforo: el de menor capacidad. */
const limitingSpace = (selected: SpaceOut[]) => selected.filter((s) => s.capacity).sort((a, b) => (a.capacity ?? 0) - (b.capacity ?? 0))[0]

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
  // Se pulsó "Editar" en Revisión: al terminar ese paso se vuelve directo a Revisión.
  const [fromReview, setFromReview] = useState(false)
  const [created, setCreated] = useState<RequestDetailOut | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  const spaces = useSpaces(guest ? "external" : undefined)
  const catalog = useSpaces().data ?? spaces.data ?? []
  const parkingCapacity = useParkingCapacity()
  const service = effectiveService(data)
  const types = useActivityTypes(service ?? undefined)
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

  // Un invitado solo puede pedir los servicios permitidos, aunque el catálogo traiga más.
  const groups = groupsForAudience(groupByService(spaces.data ?? []), guest)
  const selected = selectedSpaces(data, catalog)
  const space = selected[0]
  const limiting = limitingSpace(selected)
  const id = steps[step]!.id
  const serverError = stepError?.step === id ? stepError.message : null

  const patch = (changes: Partial<WizardData>) => setData((d) => ({ ...d, ...changes }))
  const go = (to: number) => {
    setStepError(null)
    setStep(to)
  }
  const next = () => go(step + 1)
  const back = () => go(step - 1)

  /** ¿La actividad ya capturada sigue siendo válida con el horario/espacios de `candidate`? (aforo, plazas, habitaciones) */
  function activityStillValid(candidate: WizardData): boolean {
    const svc = effectiveService(candidate)
    if (!svc) return false
    const chosen = selectedSpaces(candidate, catalog)
    const limit = limitingSpace(chosen)
    const rooms = svc === "HOSPEDAJE" || svc === "ESTACIONAMIENTO" ? Number(candidate.schedule.units) || 1 : 0
    const schema = activitySchema(svc, WITH_ATTENDEES.includes(svc) ? (limit?.capacity ?? null) : null, rooms, {
      parkingCapacity,
      parkingUnits: rooms,
      capacityLabel: chosen.length > 1 ? limit?.name : undefined,
    })
    return schema.safeParse(candidate.activity).success
  }

  /** Avanza al paso siguiente; si se venía de Revisión y lo demás sigue válido, regresa directo a ella. */
  function advance(updated: WizardData) {
    const review = steps.findIndex((s) => s.id === "review")
    if (fromReview && activityStillValid(updated)) {
      setFromReview(false)
      go(review)
    } else next()
  }

  function editStep(target: WizardStepId) {
    setFromReview(true)
    go(steps.findIndex((s) => s.id === target))
  }

  function chooseService(chosen: Service) {
    // Cambiar de servicio invalida horario y actividad, pero conserva los datos del solicitante.
    // Cocina y comedor son una sola tarjeta: pasar de uno a otro no reinicia nada.
    const sameCard = chosen === data.service || (isKitchenService(chosen) && isKitchenService(data.service))
    if (!sameCard) patch({ service: chosen, schedule: { ...emptySchedule }, activity: { ...emptyActivity } })
    next()
  }

  async function submit() {
    if (!data.service) return
    try {
      if (edit) edit.onDone(await resubmit.mutateAsync(buildPayload(data, selected, mode, true)))
      else setCreated(await create.mutateAsync(buildPayload(data, selected, mode)))
    } catch (error) {
      const target = stepForError(error)
      setStepError({ step: target, message: requestErrorMessage(error, catalog) })
      setStep(Math.max(0, steps.findIndex((s) => s.id === target)))
    }
  }

  function reset() {
    setData(initialData(null))
    setCreated(null)
    setStepError(null)
    setFromReview(false)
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
          kitchen={catalog}
          value={data.schedule}
          serverError={serverError}
          onBack={step > 0 ? back : undefined}
          onNext={(schedule) => {
            patch({ schedule })
            advance({ ...data, schedule })
          }}
        />
      )}
      {id === "activity" && service && (
        <StepActivity
          service={service}
          capacity={limiting?.capacity ?? null}
          capacityLabel={selected.length > 1 ? limiting?.name : undefined}
          parkingCapacity={parkingCapacity}
          rooms={service === "HOSPEDAJE" || service === "ESTACIONAMIENTO" ? Number(data.schedule.units) || 1 : 0}
          value={data.activity}
          serverError={serverError}
          onBack={back}
          onUnitsChange={(units) => patch({ schedule: { ...data.schedule, units: String(units) } })}
          onNext={(activity) => {
            patch({ activity })
            advance({ ...data, activity })
          }}
        />
      )}
      {id === "requester" &&
        (guest ? (
          <StepGuestRequester
            value={data.requester}
            serverError={serverError}
            onBack={back}
            onNext={(requester) => {
              patch({ requester })
              advance({ ...data, requester })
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
              advance({ ...data, orgUnitId })
            }}
          />
        ))}
      {id === "review" && (
        <StepReview
          sections={reviewSections(data, selected, typeLabel, applicant)}
          editable={steps.map((s) => s.id).filter((stepId) => stepId !== "service" && stepId !== "review")}
          onEdit={editStep}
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
