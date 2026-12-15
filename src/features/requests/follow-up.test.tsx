import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { RequestDetailOut, RequestPageOut, RequestSummaryOut, SpaceOut } from "@/shared/api/types"
import { addDays, todayInLima, toLimaISO } from "@/shared/lib/lima-time"
import { apiError, mockApi, type ApiMocks } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"

afterEach(() => vi.unstubAllGlobals())

const DAY = addDays(todayInLima(), 3)
const me = { id: "u1", email: "ana@senasa.gob.pe", full_name: "Ana Pérez", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE"] }
const session = { email: "visita@example.com" }

const summary = (over: Partial<RequestSummaryOut> = {}): RequestSummaryOut => ({
  id: "r1",
  code: "RES-2027-00001",
  service: "AUDITORIO",
  status: "PENDIENTE",
  space: { id: "s-aud", code: "AUD", name: "Auditorio" },
  items: [{ space: { id: "s-aud", code: "AUD", name: "Auditorio", service: "AUDITORIO" }, units: 1 }],
  start_at: toLimaISO(DAY, "10:00"),
  end_at: toLimaISO(DAY, "12:00"),
  check_in_date: null,
  check_out_date: null,
  requested_units: 1,
  activity_name: "Taller de inocuidad",
  submitted_at: toLimaISO(DAY, "08:00"),
  response_due_at: toLimaISO(DAY, "11:00"),
  created_at: toLimaISO(DAY, "08:00"),
  ...over,
})
const page = (items: RequestSummaryOut[]): RequestPageOut => ({ items, total: items.length, page: 1, page_size: 10 })

const detail = (over: Partial<RequestDetailOut> = {}): RequestDetailOut => ({
  ...summary(),
  purpose: "Capacitar al personal",
  activity_type: { code: "CAPACITACION", label: "Capacitación", priority: 1 },
  attendees: 40,
  external_participation: false,
  notes: null,
  responsible_name: "Ana Pérez",
  org_unit: null,
  organization_name: null,
  requester: { type: "INTERNO", name: "Ana Pérez", email: "ana@senasa.gob.pe", phone: null, doc_type: null, doc_number_masked: null },
  guests: [],
  assignments: [],
  vehicles: [],
  events: [
    { action: "OBSERVED", from_status: "EN_REVISION", to_status: "OBSERVADA", reason: "Falta el aforo", actor_label: "Área de Gestión", created_at: toLimaISO(DAY, "09:30") },
    { action: "CREATED", from_status: null, to_status: "PENDIENTE", reason: null, actor_label: "Solicitante", created_at: toLimaISO(DAY, "08:00") },
  ],
  decision_reason: null,
  cancel_reason: null,
  anonymized: false,
  can_cancel: true,
  cancel_deadline: null,
  cancel_blocked: null,
  extraordinary_cancel_email: null,
  can_resubmit: false,
  ...over,
})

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

const internal = (extra: ApiMocks = {}): ApiMocks => ({ "GET /auth/me": { body: me }, ...extra })
const urls = (fetchMock: ReturnType<typeof mockApi>) => fetchMock.mock.calls.map(([u, init]) => `${init?.method ?? "GET"} ${String(u)}`)

describe("mis solicitudes", () => {
  it("lista las solicitudes y filtra por estado con ?status=", async () => {
    const fetchMock = mockApi(internal({ "GET /requests/mine": { body: page([summary(), summary({ id: "r2", code: "RES-2027-00002", status: "APROBADA" })]) } }))
    const user = userEvent.setup()
    renderApp("/app")
    const first = await screen.findByRole("link", { name: /RES-2027-00001/ })
    expect(first).toHaveAttribute("href", "/app/solicitudes/r1")
    expect(within(first).getByText("Pendiente")).toBeInTheDocument()
    expect(within(first).getByText(/Te responderemos a más tardar el/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Aprobada" }))
    await waitFor(() => expect(urls(fetchMock).some((u) => u.includes("/requests/mine?status=APROBADA"))).toBe(true))
  })

  it("muestra el estado vacío con el botón de nueva solicitud", async () => {
    mockApi(internal({ "GET /requests/mine": { body: page([]) } }))
    renderApp("/app")
    expect(await screen.findByText("Aún no tienes solicitudes.")).toBeInTheDocument()
    expect(within(screen.getByRole("main")).getAllByRole("link", { name: /Nueva solicitud/ })).toHaveLength(2)
  })
})

describe("detalle interno", () => {
  it("muestra el historial en orden y el motivo de la observación", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "OBSERVADA", decision_reason: "Falta el aforo", can_resubmit: true }) } }))
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByRole("heading", { name: "RES-2027-00001" })).toBeInTheDocument()
    expect(within(screen.getByRole("alert")).getByText("Falta el aforo")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Corregir solicitud" })).toHaveAttribute("href", "/app/solicitudes/r1/corregir")
    const items = within(screen.getByRole("heading", { name: "Historial" }).closest("section")!).getAllByRole("listitem")
    expect(items[0]).toHaveTextContent("Solicitud registrada")
    expect(items[1]).toHaveTextContent("Observada")
  })

  it("muestra el progreso del estado con el actual resaltado", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "DERIVADA" }) } }))
    renderApp("/app/solicitudes/r1")
    const progress = await screen.findByRole("list", { name: "Progreso de la solicitud" })
    const items = within(progress).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent("Recibida (completado)")
    expect(items[1]).toHaveTextContent("Derivada a DELYC (estado actual)")
    expect(items[1]).toHaveAttribute("aria-current", "step")
    expect(items[2]).toHaveTextContent("Respuesta")
    expect(screen.getByText(/Te responderemos a más tardar el/)).toBeInTheDocument()
  })

  it("un estado final lleva texto además de color", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "RECHAZADA", can_cancel: false }) } }))
    renderApp("/app/solicitudes/r1")
    const progress = await screen.findByRole("list", { name: "Progreso de la solicitud" })
    expect(within(progress).getAllByRole("listitem")[2]).toHaveTextContent("Rechazada (estado actual)")
  })

  it("cancelar actualiza el estado", async () => {
    let cancelled = false
    mockApi(
      internal({
        "GET /requests/r1": () => ({ body: detail(cancelled ? { status: "CANCELADA", can_cancel: false, cancel_reason: "Cambió el plan" } : {}) }),
        "POST /requests/r1/cancel": (body) => {
          cancelled = true
          expect(body).toEqual({ reason: "Cambió el plan" })
          return { body: detail({ status: "CANCELADA", can_cancel: false, cancel_reason: "Cambió el plan" }) }
        },
      }),
    )
    const user = userEvent.setup()
    renderApp("/app/solicitudes/r1")
    await user.click(await screen.findByRole("button", { name: "Cancelar solicitud" }))
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar solicitud" }))
    expect(await screen.findByText(/Escribe un motivo de 3 a 500/)).toBeInTheDocument()
    await user.type(screen.getByLabelText("Motivo de la cancelación"), "Cambió el plan")
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar solicitud" }))
    expect(await screen.findByRole("list", { name: "Progreso de la solicitud" })).toHaveTextContent("Cancelada")
    expect(screen.getAllByText("Cancelada").length).toBeGreaterThan(0)
    expect(screen.getByText("Cambió el plan")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cancelar solicitud" })).not.toBeInTheDocument()
  })

  it("una solicitud anonimizada no ofrece acciones", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "OBSERVADA", anonymized: true, can_cancel: true, can_resubmit: true, decision_reason: "x" }) } }))
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByText(/fueron anonimizados/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cancelar solicitud" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Corregir solicitud" })).not.toBeInTheDocument()
  })

  it("corregir una observada precarga el asistente y reenvía con PUT", async () => {
    const observed = detail({ status: "OBSERVADA", decision_reason: "Falta el aforo", can_resubmit: true })
    const fetchMock = mockApi(
      internal({
        "GET /requests/r1": { body: observed },
        "PUT /requests/r1": { body: detail({ status: "PENDIENTE" }) },
        "GET /spaces": { body: [space({})] },
        "GET /org-units": { body: [] },
        "GET /activity-types": { body: [{ code: "CAPACITACION", service: "AUDITORIO", label: "Capacitación", priority: 1 }] },
        "GET /availability": { body: { service: "AUDITORIO", booking_mode: "HOURS", capacity_mode: "EXCLUSIVE", space_id: "s-aud", intervals: [], segments: [], nights: [] } },
      }),
    )
    const user = userEvent.setup()
    renderApp("/app/solicitudes/r1/corregir")
    expect(await screen.findByText(/Corrigiendo la solicitud RES-2027-00001/)).toBeInTheDocument()
    expect(screen.getByText(/Observación: Falta el aforo/)).toBeInTheDocument()
    expect(await screen.findByLabelText("Fecha")).toHaveValue(DAY)
    await screen.findByRole("button", { name: /^10:00 a 10:30/ })
    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    expect(await screen.findByLabelText("Nombre de la actividad")).toHaveValue("Taller de inocuidad")
    expect(screen.getByLabelText("Número de asistentes")).toHaveValue(40)
    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    await user.click(await screen.findByRole("button", { name: "Siguiente" }))
    await user.click(await screen.findByRole("button", { name: "Reenviar solicitud" }))
    await waitFor(() => expect(urls(fetchMock)).toContain("PUT /api/requests/r1"))
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT")
    expect(JSON.parse(String(put?.[1]?.body))).toMatchObject({ service: "AUDITORIO", activity_name: "Taller de inocuidad", attendees: 40, start_at: toLimaISO(DAY, "10:00") })
    expect(await screen.findByRole("heading", { name: "RES-2027-00001" })).toBeInTheDocument()
  })
})

describe("consultar (invitado)", () => {
  it("con sesión de invitado lista sus solicitudes", async () => {
    mockApi({ "GET /guest/me": { body: session }, "GET /guest/requests": { body: page([summary()]) } })
    renderApp("/consultar")
    expect(await screen.findByRole("heading", { name: "Tus solicitudes" })).toBeInTheDocument()
    expect(await screen.findByRole("link", { name: /RES-2027-00001/ })).toHaveAttribute("href", "/consultar/RES-2027-00001")
    expect(screen.getByRole("button", { name: "Cambiar correo" })).toBeInTheDocument()
  })

  it("sin sesión explica las dos formas de consultar", async () => {
    mockApi({})
    renderApp("/consultar")
    expect(await screen.findByText("Abre el enlace que te enviamos por correo")).toBeInTheDocument()
    expect(screen.getByText("Verifica tu correo con un código")).toBeInTheDocument()
  })

  it("el detalle de invitado cancela con su sesión", async () => {
    let cancelled = false
    const live = detail({ requester: { type: "EXTERNO", name: "Visita", email: "visita@example.com", phone: "999", doc_type: "DNI", doc_number_masked: "****5678" } })
    const done = { ...live, status: "CANCELADA" as const, can_cancel: false, cancel_reason: "Ya no hace falta" }
    mockApi({
      "GET /guest/me": { body: session },
      "GET /guest/requests/RES-2027-00001": () => ({ body: cancelled ? done : live }),
      "POST /guest/requests/RES-2027-00001/cancel": () => {
        cancelled = true
        return { body: done }
      },
    })
    const user = userEvent.setup()
    renderApp("/consultar/RES-2027-00001")
    expect(await screen.findByText("****5678", { exact: false })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancelar solicitud" }))
    await user.type(screen.getByLabelText("Motivo de la cancelación"), "Ya no hace falta")
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar solicitud" }))
    expect(await screen.findByRole("list", { name: "Progreso de la solicitud" })).toHaveTextContent("Cancelada")
    expect(screen.getAllByText("Cancelada").length).toBeGreaterThan(0)
  })
})

describe("cancelación extraordinaria", () => {
  const MAIL = "gestion@senasa.gob.pe"
  const deadline = toLimaISO(DAY, "07:00")

  it("dentro de plazo muestra el botón y hasta cuándo se puede cancelar", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "APROBADA", cancel_deadline: deadline }) } }))
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByRole("button", { name: "Cancelar solicitud" })).toBeInTheDocument()
    expect(screen.getByText(/Puedes cancelar hasta el/)).toBeInTheDocument()
  })

  it("fuera de plazo no hay botón y el enlace mailto lleva asunto y cuerpo codificados", async () => {
    mockApi(
      internal({
        "GET /requests/r1": { body: detail({ status: "APROBADA", can_cancel: false, cancel_blocked: "TOO_LATE", cancel_deadline: deadline, extraordinary_cancel_email: MAIL }) },
      }),
    )
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByText("El plazo para cancelar ya venció")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cancelar solicitud" })).not.toBeInTheDocument()
    const href = screen.getByRole("link", { name: "Escribir correo" }).getAttribute("href") ?? ""
    const url = new URL(href)
    expect(url.protocol).toBe("mailto:")
    expect(decodeURIComponent(url.pathname)).toBe(MAIL)
    expect(url.searchParams.get("subject")).toBe("Cancelación extraordinaria – RES-2027-00001")
    const body = url.searchParams.get("body") ?? ""
    expect(body).toContain("Código: RES-2027-00001")
    expect(body).toContain("Espacio(s): Auditorio")
    expect(body).toContain("Solicitante: Ana Pérez")
    expect(body).toMatch(/\nMotivo: $/)
    expect(screen.getByRole("button", { name: "Copiar correo" })).toBeInTheDocument()
  })

  it("sin correo configurado indica al Área de Gestión y no ofrece mailto", async () => {
    mockApi(internal({ "GET /requests/r1": { body: detail({ status: "APROBADA", can_cancel: false, cancel_blocked: "TOO_LATE", cancel_deadline: deadline }) } }))
    renderApp("/app/solicitudes/r1")
    expect(await screen.findByText(/comunícate con el Área de Gestión de SENASA/)).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Escribir correo" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Copiar correo" })).not.toBeInTheDocument()
  })

  it("un 409 CANCEL_TOO_LATE en vivo cierra el diálogo y muestra el aviso", async () => {
    mockApi(
      internal({
        "GET /requests/r1": { body: detail({ status: "APROBADA" }) },
        "POST /requests/r1/cancel": apiError(409, "CANCEL_TOO_LATE", "x", { cancel_min_minutes: 180, cancel_deadline: deadline, extraordinary_cancel_email: MAIL }),
      }),
    )
    const user = userEvent.setup()
    renderApp("/app/solicitudes/r1")
    await user.click(await screen.findByRole("button", { name: "Cancelar solicitud" }))
    await user.type(screen.getByLabelText("Motivo de la cancelación"), "Cambió el plan")
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar solicitud" }))
    expect(await screen.findByText("El plazo para cancelar ya venció")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Escribir correo" })).toBeInTheDocument()
  })
})

describe("seguimiento por enlace", () => {
  it("muestra el detalle con el token y permite cancelar enviándolo", async () => {
    let cancelled = false
    const done = detail({ status: "CANCELADA", can_cancel: false, cancel_reason: "Ya no hace falta" })
    const fetchMock = mockApi({
      "GET /tracking/RES-2027-00001": () => ({ body: cancelled ? done : detail({ status: "OBSERVADA", decision_reason: "Falta el aforo", can_resubmit: true }) }),
      "POST /tracking/RES-2027-00001/cancel": (body) => {
        expect(body).toEqual({ t: "tok-1", reason: "Ya no hace falta" })
        cancelled = true
        return { body: done }
      },
    })
    const user = userEvent.setup()
    const { router } = renderApp("/seguimiento/RES-2027-00001?t=tok-1")
    expect(await screen.findByRole("heading", { name: "RES-2027-00001" })).toBeInTheDocument()
    expect(urls(fetchMock)).toContain("GET /api/tracking/RES-2027-00001?t=tok-1")
    expect(router.state.location.search).toBe("") // el token se retira de la URL
    expect(screen.getByRole("link", { name: "verifica tu correo" })).toHaveAttribute("href", "/consultar")
    expect(screen.queryByRole("link", { name: "Corregir solicitud" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancelar solicitud" }))
    await user.type(screen.getByLabelText("Motivo de la cancelación"), "Ya no hace falta")
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar solicitud" }))
    expect(await screen.findByRole("list", { name: "Progreso de la solicitud" })).toHaveTextContent("Cancelada")
    expect(screen.getAllByText("Cancelada").length).toBeGreaterThan(0)
  })

  it("con token inválido avisa que el enlace no es válido", async () => {
    mockApi({ "GET /tracking/RES-2027-00001": apiError(404, "REQUEST_NOT_FOUND") })
    renderApp("/seguimiento/RES-2027-00001?t=malo")
    expect(await screen.findByText("El enlace no es válido o ya venció.")).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: /Consultar mis solicitudes/ })[0]).toHaveAttribute("href", "/consultar")
  })
})
