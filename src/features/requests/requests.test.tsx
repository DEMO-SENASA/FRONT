import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AvailabilityOut, RequestDetailOut, SpaceOut } from "@/shared/api/types"
import { addDays, todayInLima, toLimaISO } from "@/shared/lib/lima-time"
import { apiError, mockApi, type ApiMocks } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"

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
const SPACES: SpaceOut[] = [
  space({}),
  space({ id: "s-205", code: "H201", name: "Habitación 201", service: "HOSPEDAJE", booking_mode: "NIGHTS", capacity: null }),
  space({ id: "s-est", code: "EST", name: "Estacionamiento", service: "ESTACIONAMIENTO", capacity_mode: "POOL", capacity: 20 }),
]
const EXTERNAL = SPACES.filter((s) => s.allow_external)

const me = { id: "u1", email: "ana@senasa.gob.pe", full_name: "Ana Pérez", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE"] }
const DAY = addDays(todayInLima(), 3)

const emptyAvailability: AvailabilityOut = {
  service: "AUDITORIO",
  booking_mode: "HOURS",
  capacity_mode: "EXCLUSIVE",
  space_id: "s-aud",
  intervals: [],
  segments: [],
  nights: [],
}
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
  "GET /spaces": { body: SPACES },
  "GET /activity-types": { body: [{ code: "CAPACITACION", service: "AUDITORIO", label: "Capacitación", priority: 1 }] },
  "GET /availability": { body: emptyAvailability },
  "POST /requests": { status: 201, body: created },
  ...extra,
})

const next = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole("button", { name: "Siguiente" }))

async function chooseAuditorium(user: ReturnType<typeof userEvent.setup>) {
  // Al elegir la tarjeta se avanza solo al paso de horario.
  await user.click(await screen.findByRole("radio", { name: /Auditorio/ }))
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
  await user.type(screen.getByLabelText("Número de asistentes"), "40")
  await user.type(screen.getByLabelText("Responsable de la actividad"), "Ana Pérez")
  await next(user)
}

describe("inicio", () => {
  it("muestra solo dos botones y tarjetas que enlazan al servicio", async () => {
    mockApi({ "GET /spaces": { body: SPACES } })
    renderApp("/")
    const main = within(screen.getByRole("main"))
    expect(main.getByRole("link", { name: "Solicitar un espacio" })).toHaveAttribute("href", "/solicitar")
    expect(main.getByRole("link", { name: "Consultar solicitud" })).toHaveAttribute("href", "/consultar")
    expect(screen.queryByText("Ingresar como personal SENASA")).not.toBeInTheDocument()
    const card = await screen.findByRole("link", { name: /Auditorio/ })
    expect(card).toHaveAttribute("href", "/solicitar?servicio=AUDITORIO")
    expect(await screen.findByText(/Capacidad: 100 personas/)).toBeInTheDocument()
    expect(screen.getAllByText("Disponible para externos").length).toBeGreaterThan(0)
  })

  it("usa el respaldo estático si la API falla", async () => {
    mockApi({ "GET /spaces": apiError(500, "INTERNAL") })
    renderApp("/")
    expect(await screen.findByRole("link", { name: /Cocina/ })).toHaveAttribute("href", "/solicitar?servicio=COCINA")
  })
})

describe("asistente interno", () => {
  it("completa una solicitud de auditorio y muestra el código", async () => {
    const fetchMock = mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    expect(await screen.findByRole("radio", { name: /Auditorio/ })).toBeChecked()
    await next(user)
    await pickHours(user)
    await fillActivity(user)
    expect(await screen.findByRole("heading", { name: "Datos del solicitante" })).toBeInTheDocument()
    expect(screen.getByText("ana@senasa.gob.pe")).toBeInTheDocument()
    await next(user)
    await user.click(await screen.findByRole("button", { name: "Enviar solicitud" }))
    expect(await screen.findByText("RES-2027-00001")).toBeInTheDocument()
    expect(screen.getByText("Pendiente")).toBeInTheDocument()
    expect(screen.getByText(/Te enviamos un correo con el detalle/)).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      service: "AUDITORIO",
      space_id: "s-aud",
      start_at: toLimaISO(DAY, "10:00"),
      end_at: toLimaISO(DAY, "11:00"),
      attendees: 40,
    })
  })

  it("no permite elegir una franja ocupada", async () => {
    mockApi(
      base({
        "GET /availability": {
          body: { ...emptyAvailability, intervals: [{ start_at: toLimaISO(DAY, "10:00"), end_at: toLimaISO(DAY, "11:00"), kind: "RESERVED" }] },
        },
      }),
    )
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await chooseAuditorium(user)
    fireEvent.change(await screen.findByLabelText("Fecha"), { target: { value: DAY } })
    await waitFor(() => expect(screen.getByRole("button", { name: /^10:00 a 10:30, ocupado/ })).toBeDisabled())
    expect(screen.getByRole("option", { name: "10:00 (ocupado)" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /^11:00 a 11:30$/ })).toBeEnabled()
  })

  it("bloquea Siguiente si la anticipación es menor a 24 h", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await chooseAuditorium(user)
    fireEvent.change(await screen.findByLabelText("Fecha"), { target: { value: todayInLima() } })
    await next(user)
    expect(await screen.findByText(/al menos 24 horas de anticipación/)).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Fecha y horario" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Datos de la actividad" })).not.toBeInTheDocument()
  })

  it("vuelve al paso de horario con SLOT_UNAVAILABLE", async () => {
    mockApi(base({ "POST /requests": apiError(409, "SLOT_UNAVAILABLE", "Ocupado") }))
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await chooseAuditorium(user)
    await pickHours(user)
    await fillActivity(user)
    await next(user)
    await user.click(await screen.findByRole("button", { name: "Enviar solicitud" }))
    expect(await screen.findByRole("heading", { name: "Fecha y horario" })).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Ese horario ya no está disponible")
    // El horario elegido se conserva al volver.
    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("10:00")
  })

  it("hospedaje: valida noches libres y habitaciones contra huéspedes", async () => {
    const nights = [
      { date: addDays(DAY, 0), free_rooms: 5, total_rooms: 16 },
      { date: addDays(DAY, 1), free_rooms: 2, total_rooms: 16 },
    ]
    mockApi(base({ "GET /availability": { body: { ...emptyAvailability, service: "HOSPEDAJE", booking_mode: "NIGHTS", nights } } }))
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=HOSPEDAJE")
    expect(await screen.findByRole("radio", { name: /Hospedaje/ })).toBeChecked()
    await next(user)
    fireEvent.change(await screen.findByLabelText("Fecha de ingreso"), { target: { value: DAY } })
    fireEvent.change(screen.getByLabelText("Fecha de salida"), { target: { value: addDays(DAY, 2) } })
    fireEvent.change(screen.getByLabelText("Número de habitaciones"), { target: { value: "3" } })
    await screen.findByText("Habitaciones libres por noche")
    await next(user)
    expect(await screen.findByText(/Solo hay 2 habitaciones libres/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText("Número de habitaciones"), { target: { value: "2" } })
    await next(user)

    await user.type(await screen.findByLabelText("Actividad vinculada"), "Visita técnica")
    await user.type(screen.getByLabelText("Motivo del hospedaje"), "Supervisión")
    await screen.findByRole("option", { name: "Capacitación" })
    await user.selectOptions(screen.getByLabelText("Tipo de actividad"), "CAPACITACION")
    await user.type(screen.getByLabelText("Servidor responsable"), "Ana Pérez")
    await user.type(screen.getByLabelText("Nombre completo"), "Luis Soto")
    await user.type(screen.getByLabelText("Número de documento"), "12345678")
    await next(user)
    expect(await screen.findByText(/no puede haber más habitaciones que huéspedes/)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Agregar huésped" }))
    const names = screen.getAllByLabelText("Nombre completo")
    expect(names).toHaveLength(2)
    await user.type(names[1]!, "Rosa Díaz")
    await user.type(screen.getAllByLabelText("Número de documento")[1]!, "87654321")
    await next(user)
    expect(await screen.findByRole("heading", { name: "Datos del solicitante" })).toBeInTheDocument()
  })
})

describe("asistente de invitado", () => {
  it("exige consentimiento y DNI de 8 dígitos", async () => {
    mockApi({
      ...base(),
      "GET /auth/me": apiError(401, "UNAUTHENTICATED"),
      "GET /spaces": { body: EXTERNAL },
      "GET /guest/me": { body: { email: "ext@correo.com", expires_at: "2030-01-01T00:00:00Z" } },
    })
    const user = userEvent.setup()
    renderApp("/solicitar?servicio=AUDITORIO")
    expect(await screen.findByText(/Verificado:/)).toHaveTextContent("ext@correo.com")
    expect(await screen.findByRole("radio", { name: /Auditorio/ })).toBeChecked()
    await next(user)
    await pickHours(user)
    await fillActivity(user)

    await user.type(await screen.findByLabelText("Nombre completo"), "Carlos Ruiz")
    await user.type(screen.getByLabelText("Teléfono"), "987654321")
    await user.type(screen.getByLabelText("Número de documento"), "1234")
    await user.type(screen.getByLabelText("Entidad u organización"), "Colegio X")
    await next(user)
    expect(await screen.findByText("El DNI debe tener 8 dígitos.")).toBeInTheDocument()
    expect(screen.getByText("Debes autorizar el tratamiento de tus datos personales.")).toBeInTheDocument()

    await user.clear(screen.getByLabelText("Número de documento"))
    await user.type(screen.getByLabelText("Número de documento"), "12345678")
    await user.click(screen.getByRole("checkbox", { name: /Autorizo el tratamiento/ }))
    await next(user)
    expect(await screen.findByRole("heading", { name: "Revisa y envía" })).toBeInTheDocument()
  })
})

describe("asistente: avance y horario (UX)", () => {
  it("al elegir una tarjeta de servicio avanza solo, también con teclado", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva")
    await user.click(await screen.findByRole("radio", { name: /Auditorio/ }))
    expect(await screen.findByRole("heading", { name: "Fecha y horario" })).toBeInTheDocument()
  })

  it("con el teclado (Espacio) también avanza", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva")
    const radio = await screen.findByRole("radio", { name: /Auditorio/ })
    radio.focus()
    await user.keyboard(" ")
    expect(await screen.findByRole("heading", { name: "Fecha y horario" })).toBeInTheDocument()
  })

  it("con ?servicio= queda preseleccionado y no avanza hasta pulsar Siguiente", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    expect(await screen.findByRole("radio", { name: /Auditorio/ })).toBeChecked()
    expect(screen.getByRole("heading", { name: "Elige el servicio" })).toBeInTheDocument()
    await next(user)
    expect(await screen.findByRole("heading", { name: "Fecha y horario" })).toBeInTheDocument()
  })

  it("elige el rango tocando inicio y fin en la grilla, y un bloque ocupado no hace nada", async () => {
    mockApi(
      base({
        "GET /availability": {
          body: { ...emptyAvailability, intervals: [{ start_at: toLimaISO(DAY, "13:00"), end_at: toLimaISO(DAY, "13:30"), kind: "RESERVED" }] },
        },
      }),
    )
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await chooseAuditorium(user)
    fireEvent.change(await screen.findByLabelText("Fecha"), { target: { value: DAY } })
    expect(await screen.findByRole("group", { name: "Mañana" })).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Tarde" })).toBeInTheDocument()

    await user.click(await screen.findByRole("button", { name: /^10:00 a 10:30$/ }))
    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("10:00")
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("10:30")
    // Segundo toque posterior: el fin es el final de ese bloque.
    await user.click(screen.getByRole("button", { name: /^11:30 a 12:00$/ }))
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("12:00")
    expect(screen.getByText(/10:00–12:00 \(2 h\)/)).toBeInTheDocument()

    // Tocar un ocupado no cambia nada.
    await user.click(screen.getByRole("button", { name: /^13:00 a 13:30, ocupado$/ }))
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("12:00")

    // Un rango que incluye el ocupado muestra error.
    await user.click(screen.getByRole("button", { name: /^12:00 a 12:30$/ }))
    await user.click(screen.getByRole("button", { name: /^14:00 a 14:30$/ }))
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("14:30")
    expect(await screen.findByText("El horario elegido cruza franjas ocupadas o bloqueadas.")).toBeInTheDocument()
  })

  it("Editar en Revisión vuelve al paso y, al pulsar Siguiente, regresa a Revisión", async () => {
    mockApi(base())
    const user = userEvent.setup()
    renderApp("/app/nueva?servicio=AUDITORIO")
    await chooseAuditorium(user)
    await pickHours(user)
    await fillActivity(user)
    await next(user)
    expect(await screen.findByRole("heading", { name: "Revisa y envía" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Editar Actividad" }))
    const name = await screen.findByLabelText("Nombre de la actividad")
    expect(name).toHaveValue("Taller")
    await user.clear(name)
    await user.type(name, "Taller corregido")
    await next(user)
    expect(await screen.findByRole("heading", { name: "Revisa y envía" })).toBeInTheDocument()
    expect(screen.getByText("Taller corregido")).toBeInTheDocument()
  })
})
