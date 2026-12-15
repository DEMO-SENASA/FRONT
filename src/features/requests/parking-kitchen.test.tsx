import { fireEvent, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { groupByService, groupsForAudience, itemText, kitchenSpaces, mergeKitchenGroups } from "@/features/catalog/services"
import { ApiError } from "@/shared/api/client"
import type { AvailabilityOut, RequestDetailOut, SpaceOut } from "@/shared/api/types"
import { addDays, todayInLima, toLimaISO } from "@/shared/lib/lima-time"
import { apiError, mockApi, type ApiMocks } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import { requestErrorMessage } from "./errors"
import { buildPayload, effectiveService, type WizardData } from "./payload"
import { emptySchedule } from "./schedule"
import { activitySchema, emptyActivity, emptyRequester, normalizePlate, vehicleSchema } from "./schemas"

afterEach(() => vi.unstubAllGlobals())

const space = (over: Partial<SpaceOut>): SpaceOut => ({
  id: "s-aud",
  code: "AUD",
  name: "Auditorio",
  service: "AUDITORIO",
  booking_mode: "HOURS",
  capacity_mode: "EXCLUSIVE",
  capacity: 100,
  location: null,
  description: null,
  photo_url: null,
  allow_external: true,
  open_time: "08:00",
  close_time: "21:00",
  min_advance_minutes: 1440,
  ...over,
})
const AUD = space({})
const COC = space({ id: "s-coc", code: "COC", name: "Cocina", service: "COCINA", capacity: 10, allow_external: false })
const COM = space({ id: "s-com", code: "COM", name: "Comedor", service: "COMEDOR", capacity: 40, allow_external: false })
const HAB = space({ id: "s-205", code: "H201", name: "Habitación 201", service: "HOSPEDAJE", booking_mode: "NIGHTS", capacity: null })
const EST = space({ id: "s-est", code: "EST", name: "Estacionamiento", service: "ESTACIONAMIENTO", capacity_mode: "POOL", capacity: 20, allow_external: false })
const ALL = [AUD, COC, COM, HAB, EST]

const DAY = addDays(todayInLima(), 3)

describe("placa", () => {
  it("normaliza a mayúsculas sin espacios", () => {
    expect(normalizePlate(" abc 123 ")).toBe("ABC123")
    expect(vehicleSchema.parse({ plate: "ab-c 123", description: "" }).plate).toBe("AB-C123")
  })

  it("rechaza placas fuera de 5-10 caracteres o con símbolos", () => {
    for (const plate of ["AB12", "ABCDEFGHIJK", "ABC#123", ""]) {
      expect(vehicleSchema.safeParse({ plate, description: "" }).success).toBe(false)
    }
    expect(vehicleSchema.safeParse({ plate: "ABC123", description: "x".repeat(101) }).success).toBe(false)
  })
})

describe("reglas del estacionamiento", () => {
  const base = { ...emptyActivity, activity_name: "A", purpose: "B", activity_type: "X", attendees: "10", responsible_name: "Ana" }
  const messages = (service: Parameters<typeof activitySchema>[0], values: typeof base, rooms = 0) => {
    const result = activitySchema(service, 100, rooms, { parkingUnits: rooms }).safeParse(values)
    return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
  }

  it("auditorio: plazas entre 1 y la capacidad y vehículos hasta las plazas", () => {
    const parking = (count: string, plates: string[]) => ({ ...base, parking: { enabled: true, count, vehicles: plates.map((plate) => ({ plate, description: "" })) } })
    expect(messages("AUDITORIO", parking("2", ["ABC123", "XYZ987"]))).toEqual([])
    expect(messages("AUDITORIO", parking("21", []))[0]).toContain("parking.count")
    expect(messages("AUDITORIO", parking("1", ["ABC123", "XYZ987"]))[0]).toContain("parking.vehicles")
    expect(messages("AUDITORIO", parking("2", ["A1"]))[0]).toContain("parking.vehicles.0.plate")
    // Sin la opción activada no se valida nada del estacionamiento.
    expect(messages("AUDITORIO", { ...base, parking: { enabled: false, count: "99", vehicles: [{ plate: "?", description: "" }] } })).toEqual([])
  })

  it("estacionamiento solo: vehículos hasta las plazas pedidas", () => {
    const values = { ...base, parking: { enabled: false, count: "1", vehicles: [{ plate: "ABC123", description: "" }, { plate: "XYZ987", description: "" }] } }
    expect(messages("ESTACIONAMIENTO", values, 2)).toEqual([])
    expect(messages("ESTACIONAMIENTO", values, 1)[0]).toContain("parking.vehicles")
  })
})

describe("payload", () => {
  const data = (over: Partial<WizardData>): WizardData => ({
    service: "AUDITORIO",
    schedule: { ...emptySchedule, date: DAY, startTime: "10:00", endTime: "11:00" },
    activity: { ...emptyActivity, activity_name: "Taller", purpose: "P", activity_type: "CAP", attendees: "40", responsible_name: "Ana" },
    requester: { ...emptyRequester },
    orgUnitId: "",
    ...over,
  })

  it("auditorio con estacionamiento adicional", () => {
    const d = data({})
    d.activity = { ...d.activity, parking: { enabled: true, count: "3", vehicles: [{ plate: "abc 123", description: " Camioneta " }, { plate: "xyz-987", description: "" }] } }
    expect(buildPayload(d, [AUD], "internal")).toMatchObject({
      service: "AUDITORIO",
      space_id: "s-aud",
      parking: { spaces_count: 3, vehicles: [{ plate: "ABC123", description: "Camioneta" }, { plate: "XYZ-987", description: null }] },
    })
    expect(buildPayload(data({}), [AUD], "internal")).toMatchObject({ parking: null })
  })

  it("cocina y comedor: service y space_ids según la elección", () => {
    const cases = [
      { kitchen: "COCINA", service: "COCINA", ids: ["s-coc"] },
      { kitchen: "COMEDOR", service: "COMEDOR", ids: ["s-com"] },
      { kitchen: "AMBOS", service: "COCINA", ids: ["s-coc", "s-com"] },
    ] as const
    for (const c of cases) {
      const d = data({ service: "COMEDOR", schedule: { ...emptySchedule, date: DAY, startTime: "10:00", endTime: "11:00", kitchen: c.kitchen } })
      expect(effectiveService(d)).toBe(c.service)
      const payload = buildPayload(d, kitchenSpaces(ALL, c.kitchen), "internal") as Record<string, unknown>
      expect(payload).toMatchObject({ service: c.service, space_ids: c.ids })
      expect(payload).not.toHaveProperty("space_id")
    }
  })

  it("estacionamiento solo con vehículos", () => {
    const d = data({ service: "ESTACIONAMIENTO", schedule: { ...emptySchedule, date: DAY, startTime: "10:00", endTime: "11:00", units: "2" } })
    d.activity = { ...d.activity, parking: { enabled: false, count: "1", vehicles: [{ plate: "abc123", description: "" }] } }
    expect(buildPayload(d, [EST], "internal")).toMatchObject({ service: "ESTACIONAMIENTO", spaces_count: 2, vehicles: [{ plate: "ABC123", description: null }] })
  })
})

describe("servicios visibles", () => {
  const groups = groupByService(ALL)
  it("el invitado solo ve auditorio y hospedaje, aunque el catálogo traiga más", () => {
    expect(groupsForAudience(groups, true).map((g) => g.service)).toEqual(["AUDITORIO", "HOSPEDAJE"])
    expect(groupsForAudience(groups, false).map((g) => g.service)).toEqual(["AUDITORIO", "COCINA", "COMEDOR", "HOSPEDAJE", "ESTACIONAMIENTO"])
  })
  it("cocina y comedor forman una sola tarjeta", () => {
    expect(mergeKitchenGroups(groups).map((g) => g.service)).toEqual(["AUDITORIO", "COCINA", "HOSPEDAJE", "ESTACIONAMIENTO"])
  })
})

describe("errores con space_code", () => {
  it("nombra el espacio que falló o usa el código", () => {
    const err = (code: string, space_code: string) => new ApiError(409, code, "x", { space_code })
    expect(requestErrorMessage(err("SLOT_UNAVAILABLE", "EST"), ALL)).toBe("Estacionamiento ya no está disponible en ese horario. Elige otro.")
    expect(requestErrorMessage(err("CAPACITY_EXCEEDED", "XYZ"), ALL)).toContain("XYZ")
  })
})

// ---- Pantallas ----

const me = { id: "u1", email: "ana@senasa.gob.pe", full_name: "Ana Pérez", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE"] }
const emptyAvailability: AvailabilityOut = { service: "AUDITORIO", booking_mode: "HOURS", capacity_mode: "EXCLUSIVE", space_id: "s-aud", intervals: [], segments: [], nights: [] }
const created = {
  id: "r1",
  code: "RES-2027-00001",
  service: "AUDITORIO",
  status: "PENDIENTE",
  space: { id: "s-aud", code: "AUD", name: "Auditorio" },
  items: [{ space: { id: "s-aud", code: "AUD", name: "Auditorio", service: "AUDITORIO" }, units: 1 }],
  vehicles: [],
  start_at: toLimaISO(DAY, "10:00"),
  end_at: toLimaISO(DAY, "11:00"),
  check_in_date: null,
  check_out_date: null,
  activity_name: "Taller",
  response_due_at: toLimaISO(DAY, "12:00"),
} as unknown as RequestDetailOut
const base = (extra: ApiMocks = {}): ApiMocks => ({
  "GET /auth/me": { body: me },
  "GET /org-units": { body: [] },
  "GET /spaces": { body: ALL },
  "GET /activity-types": { body: [{ code: "CAPACITACION", service: "AUDITORIO", label: "Capacitación", priority: 1 }] },
  "GET /availability": { body: emptyAvailability },
  "POST /requests": { status: 201, body: created },
  ...extra,
})
const next = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole("button", { name: "Siguiente" }))

/** Espera el paso de servicio (ya preseleccionado por la URL) y avanza. */
async function start(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole("radio", { checked: true })
  await next(user)
}

async function pickHours(user: ReturnType<typeof userEvent.setup>) {
  fireEvent.change(await screen.findByLabelText("Fecha"), { target: { value: DAY } })
  await user.click(await screen.findByRole("button", { name: /^10:00 a 10:30/ }))
  await user.selectOptions(screen.getByLabelText("Hora de fin"), "11:00")
  await next(user)
}

async function fillActivity(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText("Nombre de la actividad"), "Taller")
  await user.type(screen.getByLabelText("Propósito"), "Capacitar al personal")
  await screen.findByRole("option", { name: "Capacitación" })
  await user.selectOptions(screen.getByLabelText("Tipo de actividad"), "CAPACITACION")
  await user.type(screen.getByLabelText("Número de asistentes"), "5")
  await user.type(screen.getByLabelText("Responsable de la actividad"), "Ana Pérez")
}

describe("asistente: auditorio con estacionamiento", () => {
  it("envía el adicional con plazas y vehículos y muestra el aviso", async () => {
    const fetchMock = mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await start(user)
    await pickHours(user)
    await fillActivity(user)
    expect(screen.getByRole("switch", { name: /Estacionamiento para tu evento/ })).toHaveAttribute("aria-checked", "false")
    expect(screen.queryByLabelText("Número de plazas")).not.toBeInTheDocument()
    await user.click(screen.getByRole("switch", { name: /Estacionamiento para tu evento/ }))
    expect(screen.getByText(/Capacidad compartida: 20 plazas en total/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText("Número de plazas"), { target: { value: "2" } })
    await user.click(screen.getByRole("button", { name: /Agregar manualmente/ }))
    expect(screen.getByLabelText("Placa")).toHaveFocus()
    await user.type(screen.getByLabelText("Placa"), "abc 123")
    await user.type(screen.getByLabelText(/Descripción/), "Camioneta blanca")
    await next(user)
    await next(user)
    expect(await screen.findByText("ABC123 · Camioneta blanca")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }))
    await screen.findByText("RES-2027-00001")
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      service: "AUDITORIO",
      parking: { spaces_count: 2, vehicles: [{ plate: "ABC123", description: "Camioneta blanca" }] },
    })
  })

  it("no deja registrar más vehículos que plazas", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await start(user)
    await pickHours(user)
    await fillActivity(user)
    await user.click(screen.getByRole("switch", { name: /Estacionamiento para tu evento/ }))
    await user.click(screen.getByRole("button", { name: /Agregar manualmente/ }))
    expect(screen.getByRole("button", { name: /Agregar manualmente/ })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Quitar vehículo 1" }))
    expect(screen.queryByLabelText("Placa")).not.toBeInTheDocument()
  })

  it("el invitado también ve la opción y solo auditorio y hospedaje", async () => {
    mockApi({
      ...base(),
      "GET /auth/me": apiError(401, "UNAUTHENTICATED"),
      "GET /spaces": { body: ALL },
      "GET /guest/me": { body: { email: "ext@correo.com", expires_at: "2030-01-01T00:00:00Z" } },
    })
    const user = userEvent.setup()
    renderApp("/solicitar")
    expect(await screen.findByRole("radio", { name: /Auditorio/ })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Hospedaje/ })).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: /Estacionamiento/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: /Cocina/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole("radio", { name: /Auditorio/ }))
    await pickHours(user)
    expect(await screen.findByRole("switch", { name: /Estacionamiento para tu evento/ })).toBeInTheDocument()
  })
})

describe("asistente: cocina y comedor", () => {
  it("el interno ve una sola tarjeta y elige cocina, comedor o ambos", async () => {
    const fetchMock = mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva")
    expect(await screen.findByRole("radio", { name: /Cocina y comedor/ })).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: /^Comedor/ })).not.toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Estacionamiento/ })).toBeInTheDocument()
    await user.click(screen.getByRole("radio", { name: /Cocina y comedor/ }))
    expect(await screen.findByRole("radio", { name: "Solo cocina" })).toBeChecked()
    await user.click(screen.getByRole("radio", { name: "Cocina y comedor" }))
    await pickHours(user)
    await fillActivity(user)
    await next(user)
    await next(user)
    await user.click(await screen.findByRole("button", { name: "Enviar solicitud" }))
    await screen.findByText("RES-2027-00001")
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")
    const body = JSON.parse(String(post?.[1]?.body))
    expect(body).toMatchObject({ service: "COCINA", space_ids: ["s-coc", "s-com"] })
    expect(body.space_id).toBeUndefined()
  })

  it("valida los asistentes contra la menor capacidad de los espacios elegidos", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=COMEDOR")
    await start(user)
    await user.click(screen.getByRole("radio", { name: "Cocina y comedor" }))
    await pickHours(user)
    await user.type(await screen.findByLabelText("Número de asistentes"), "30")
    await next(user)
    expect(await screen.findByText(/La capacidad máxima es de 10 personas \(Cocina\)/)).toBeInTheDocument()
  })
})

describe("detalle: ítems y vehículos", () => {
  const detail = {
    ...created,
    purpose: "P",
    activity_type: null,
    attendees: 10,
    external_participation: false,
    notes: null,
    responsible_name: "Ana",
    org_unit: null,
    organization_name: null,
    requester: { type: "INTERNO", name: "Ana", email: "ana@senasa.gob.pe", phone: null, doc_type: null, doc_number_masked: null },
    guests: [],
    assignments: [],
    events: [],
    decision_reason: null,
    cancel_reason: null,
    anonymized: false,
    can_cancel: false,
    cancel_deadline: null,
    cancel_blocked: null,
    extraordinary_cancel_email: null,
    can_resubmit: false,
    items: [
      { space: { id: "s-aud", code: "AUD", name: "Auditorio", service: "AUDITORIO" }, units: 1 },
      { space: { id: "s-est", code: "EST", name: "Estacionamiento", service: "ESTACIONAMIENTO" }, units: 3 },
    ],
    vehicles: [
      { plate: "ABC123", description: "Camioneta" },
      { plate: null, description: null },
    ],
  } as unknown as RequestDetailOut

  it("lista espacios con plazas y vehículos (placa anonimizada)", async () => {
    mockApi({ "GET /auth/me": { body: me }, "GET /requests/r1": { body: detail } })
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByText("Estacionamiento · 3 plazas")).toBeInTheDocument()
    const vehicles = within(screen.getByRole("heading", { name: "Vehículos" }).closest("section")!)
    expect(vehicles.getByText("ABC123")).toBeInTheDocument()
    expect(vehicles.getByText("Camioneta")).toBeInTheDocument()
    expect(vehicles.getByText("Anonimizada")).toBeInTheDocument()
  })

  it("sin vehículos (seguimiento sin sesión) no muestra la sección", async () => {
    mockApi({ "GET /auth/me": { body: me }, "GET /requests/r1": { body: { ...detail, vehicles: [] } } })
    renderApp("/app/solicitudes/r1")
    await screen.findByText("Estacionamiento · 3 plazas")
    expect(screen.queryByRole("heading", { name: "Vehículos" })).not.toBeInTheDocument()
  })

  it("itemText omite las plazas en espacios de uso exclusivo", () => {
    expect(itemText({ space: { id: "x", code: "AUD", name: "Auditorio", service: "AUDITORIO" }, units: 1 })).toBe("Auditorio")
  })
})
