import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { SpaceOut, StaffRequestDetailOut, StaffRequestItemOut } from "@/shared/api/types"
import { apiError, mockApi, type ApiMocks } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import { dueInfo } from "./due"
import { filtersFromParams, filtersToParams, mineStatuses } from "./filters"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const me = { id: "9", email: "rev@senasa.gob.pe", full_name: "Rita Revisora", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE", "REVISOR"] }
const room = (n: number) => ({ id: `room-${n}`, code: `H20${n}`, name: `Habitación 20${n}`, service: "HOSPEDAJE" }) as SpaceOut
const spaces = [room(1), room(2), room(3)]

const item = (over: Partial<StaffRequestItemOut> = {}): StaffRequestItemOut =>
  ({
    id: "r1",
    code: "RES-0001",
    service: "AUDITORIO",
    status: "PENDIENTE",
    space: { id: "s1", code: "AUD", name: "Auditorio" },
    start_at: "2027-03-15T14:00:00Z",
    end_at: "2027-03-15T17:00:00Z",
    check_in_date: null,
    check_out_date: null,
    requested_units: 1,
    items: [],
    activity_name: "Taller",
    submitted_at: "2027-03-10T14:00:00Z",
    response_due_at: "2027-03-10T17:00:00Z",
    created_at: "2027-03-10T14:00:00Z",
    requester_type: "INTERNO",
    requester_name: "Ana Pérez",
    organization: null,
    priority: 1,
    is_overdue: false,
    minutes_to_due: 120,
    ...over,
  }) as StaffRequestItemOut

const detail = (over: Partial<StaffRequestDetailOut> = {}): StaffRequestDetailOut =>
  ({
    ...item(),
    purpose: "Capacitación",
    activity_type: null,
    attendees: 20,
    external_participation: false,
    notes: null,
    responsible_name: null,
    org_unit: null,
    organization_name: null,
    requester: { type: "INTERNO", name: "Ana Pérez", email: "ana@senasa.gob.pe", phone: null, doc_type: "DNI", doc_number_masked: "****5678", doc_number: "12345678" },
    guests: [],
    vehicles: [],
    assignments: [],
    events: [{ action: "CREATED", from_status: null, to_status: "PENDIENTE", reason: null, actor_label: "Solicitante", actor_name: "Ana Pérez", created_at: "2027-03-10T14:00:00Z", meta: {} }],
    decision_reason: null,
    cancel_reason: null,
    anonymized: false,
    can_cancel: false,
    can_resubmit: false,
    allowed_actions: ["start-review", "reject"],
    conflicts: { requests: [], assignments: [], blocks: [], free_room_ids: null, free_units: null },
    ...over,
  }) as StaffRequestDetailOut

const counters = { by_status: { PENDIENTE: 3, EN_REVISION: 1 }, overdue: 2, mine_to_act: 4 }
const setup = (extra: ApiMocks = {}) =>
  mockApi({
    "GET /auth/me": { body: me },
    "GET /spaces": { body: spaces },
    "GET /staff/requests": { body: { items: [item(), item({ id: "r2", code: "RES-0002", minutes_to_due: 30 })], total: 2, page: 1, page_size: 20 } },
    "GET /staff/requests/counters": { body: counters },
    "GET /staff/requests/r1": { body: detail() },
    ...extra,
  })

describe("semáforo del plazo", () => {
  const base = { status: "PENDIENTE" as const, is_overdue: false }
  it("verde con más de 60 min", () => {
    expect(dueInfo({ ...base, minutes_to_due: 61 })).toMatchObject({ level: "ok", text: "Vence en 1 h 1 min" })
  })
  it("ámbar con 60 min o menos", () => {
    expect(dueInfo({ ...base, minutes_to_due: 60 })?.level).toBe("warning")
    expect(dueInfo({ ...base, minutes_to_due: 45 })).toMatchObject({ level: "warning", text: "Vence en 45 min" })
    expect(dueInfo({ ...base, minutes_to_due: 0.4 })).toMatchObject({ level: "warning", text: "Vence en menos de 1 min" })
  })
  it("rojo si está vencida", () => {
    expect(dueInfo({ ...base, is_overdue: true, minutes_to_due: -120 })).toMatchObject({ level: "overdue", text: "Vencida hace 2 h" })
  })
  it("sin semáforo fuera de trámite", () => {
    expect(dueInfo({ status: "APROBADA", is_overdue: false, minutes_to_due: null })).toBeNull()
  })
})

describe("filtros y URL", () => {
  it("van y vienen entre la URL y los parámetros", () => {
    const params = new URLSearchParams("status=PENDIENTE&status=DERIVADA&service=HOSPEDAJE&overdue=true&page=3&q=ana&requester_type=EXTERNO&from=2027-03-01")
    const filters = filtersFromParams(params)
    expect(filters).toMatchObject({ statuses: ["PENDIENTE", "DERIVADA"], service: "HOSPEDAJE", overdue: true, page: 3, q: "ana", requesterType: "EXTERNO", from: "2027-03-01" })
    const sorted = (p: URLSearchParams) => [...p.entries()].map(([k, v]) => `${k}=${v}`).sort()
    expect(sorted(filtersToParams(filters))).toEqual(sorted(params))
    expect(filtersFromParams(new URLSearchParams("status=XX&service=YY&page=-2"))).toMatchObject({ statuses: [], service: "", page: 1 })
  })

  it("la bandeja pide a la API lo que dice la URL y al filtrar vuelve a la página 1", async () => {
    const fetchMock = setup()
    const u = userEvent.setup()
    renderApp("/gestion?status=PENDIENTE&service=AUDITORIO&page=2")
    await screen.findAllByText("RES-0001")
    const urls = () => fetchMock.mock.calls.map(([url]) => String(url))
    expect(urls().some((x) => x.includes("/staff/requests?") && x.includes("status=PENDIENTE") && x.includes("service=AUDITORIO") && x.includes("page=2"))).toBe(true)
    expect(screen.getByLabelText("Estado")).toHaveValue("PENDIENTE")
    await u.selectOptions(screen.getByLabelText("Servicio"), "HOSPEDAJE")
    await waitFor(() => expect(urls().some((x) => x.includes("service=HOSPEDAJE") && !x.includes("page="))).toBe(true))
  })

  it("muestra contadores y semáforo con texto", async () => {
    setup()
    renderApp("/gestion")
    expect((await screen.findAllByText("Vence en 2 h")).length).toBeGreaterThan(0)
    expect(screen.getAllByText("Vence en 30 min").length).toBeGreaterThan(0)
    expect(await screen.findByRole("button", { name: /Te toca/ })).toHaveTextContent("4")
  })
})

describe("detalle y acciones", () => {
  it("solo muestra las acciones permitidas", async () => {
    setup()
    renderApp("/gestion/solicitudes/r1")
    await screen.findByRole("heading", { name: "RES-0001" })
    const actions = screen.getByRole("region", { name: "Acciones" })
    expect(within(actions).getByRole("button", { name: "Tomar en revisión" })).toBeInTheDocument()
    expect(within(actions).getByRole("button", { name: "Rechazar" })).toBeInTheDocument()
    expect(within(actions).queryByRole("button", { name: "Aprobar" })).not.toBeInTheDocument()
    expect(within(actions).queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument()
  })

  it("rechazar exige motivo y no llama al BACK sin él", async () => {
    const reject = vi.fn(() => ({ body: detail({ status: "RECHAZADA", allowed_actions: [] }) }))
    setup({ "POST /staff/requests/r1/reject": reject })
    const u = userEvent.setup()
    renderApp("/gestion/solicitudes/r1")
    await u.click(await screen.findByRole("button", { name: "Rechazar" }))
    await u.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Rechazar" }))
    expect(await screen.findByText(/al menos 3 caracteres/)).toBeInTheDocument()
    expect(reject).not.toHaveBeenCalled()
    await u.type(screen.getByLabelText("Motivo del rechazo"), "No hay cupo")
    await u.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Rechazar" }))
    await waitFor(() => expect(reject).toHaveBeenCalledWith({ reason: "No hay cupo" }))
  })

  it("aprobar hospedaje exige la cantidad de habitaciones pedidas", async () => {
    let sent: unknown
    const lodging = detail({
      service: "HOSPEDAJE",
      status: "DERIVADA",
      requested_units: 2,
      allowed_actions: ["approve"],
      conflicts: { requests: [], assignments: [], blocks: [], free_room_ids: ["room-1", "room-2", "room-3"], free_units: null },
    })
    setup({ "GET /staff/requests/r1": { body: lodging }, "POST /staff/requests/r1/approve": (body) => ((sent = body), { body: detail({ allowed_actions: [] }) }) })
    const u = userEvent.setup()
    renderApp("/gestion/solicitudes/r1")
    await u.click(await screen.findByRole("button", { name: "Aprobar" }))
    const dialog = await screen.findByRole("dialog")
    await u.click(within(dialog).getByLabelText("Habitación 201"))
    await u.click(within(dialog).getByRole("button", { name: "Aprobar" }))
    expect(await within(dialog).findByText("Elige exactamente 2 habitaciones.")).toBeInTheDocument()
    expect(sent).toBeUndefined()
    await u.click(within(dialog).getByLabelText("Habitación 203"))
    await u.click(within(dialog).getByRole("button", { name: "Aprobar" }))
    await waitFor(() => expect(sent).toEqual({ room_ids: ["room-1", "room-3"] }))
  })

  it("muestra el mensaje de un error 409", async () => {
    setup({
      "GET /staff/requests/r1": { body: detail({ status: "DERIVADA", allowed_actions: ["approve"] }) },
      "POST /staff/requests/r1/approve": apiError(409, "SLOT_UNAVAILABLE", "Mensaje del servidor", { space_code: "H201" }),
    })
    const u = userEvent.setup()
    renderApp("/gestion/solicitudes/r1")
    await u.click(await screen.findByRole("button", { name: "Aprobar" }))
    await u.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Aprobar" }))
    expect(await screen.findByText("Habitación 201 ya no está disponible en ese horario. Elige otro.")).toBeInTheDocument()
  })
})

describe("aprobación directa del ADMIN", () => {
  it("avisa en PENDIENTE y cambia el botón; en DERIVADA no", async () => {
    setup({ "GET /staff/requests/r1": { body: detail({ status: "PENDIENTE", allowed_actions: ["approve"] }) } })
    const u = userEvent.setup()
    const first = renderApp("/gestion/solicitudes/r1")
    await u.click(await screen.findByRole("button", { name: "Aprobar" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(/Aprobación directa: se omite la derivación a DELYC/)).toBeInTheDocument()
    expect(within(dialog).getByRole("button", { name: "Aprobar directamente" })).toBeInTheDocument()
    first.unmount()

    setup({ "GET /staff/requests/r1": { body: detail({ status: "DERIVADA", allowed_actions: ["approve"] }) } })
    renderApp("/gestion/solicitudes/r1")
    await u.click(await screen.findByRole("button", { name: "Aprobar" }))
    const second = await screen.findByRole("dialog")
    expect(within(second).queryByText(/Aprobación directa/)).not.toBeInTheDocument()
    expect(within(second).getByRole("button", { name: "Aprobar" })).toBeInTheDocument()
  })

  it("el historial rotula el evento directo", async () => {
    const events = [{ action: "APPROVED", from_status: "PENDIENTE", to_status: "APROBADA", reason: null, actor_label: "Admin", actor_name: "Root", created_at: "2027-03-10T15:00:00Z", meta: { direct: true } }]
    setup({ "GET /staff/requests/r1": { body: detail({ events } as Partial<StaffRequestDetailOut>) } })
    renderApp("/gestion/solicitudes/r1")
    expect(await screen.findByText("Aprobación directa")).toBeInTheDocument()
  })

  it("«te toca» del ADMIN une los estados sin duplicar", () => {
    expect(mineStatuses({ revisor: false, aprobador: false, admin: true })).toEqual(["PENDIENTE", "EN_REVISION", "DERIVADA"])
    expect(mineStatuses({ revisor: true, aprobador: false, admin: true })).toEqual(["PENDIENTE", "EN_REVISION", "DERIVADA"])
    expect(mineStatuses({ revisor: true, aprobador: false })).toEqual(["PENDIENTE", "EN_REVISION"])
    expect(mineStatuses({ revisor: false, aprobador: false })).toEqual([])
  })
})

describe("siguiente solicitud tras una acción", () => {
  const rejected = () => ({ body: detail({ status: "RECHAZADA", allowed_actions: [] }) })
  async function reject(u: ReturnType<typeof userEvent.setup>) {
    await u.click(await screen.findByRole("button", { name: "Rechazar" }))
    await u.type(await screen.findByLabelText("Motivo del rechazo"), "No hay cupo")
    await u.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Rechazar" }))
  }

  it("ofrece la siguiente solicitud que te toca, sin repetir la actual", async () => {
    const fn = setup({ "POST /staff/requests/r1/reject": rejected })
    const u = userEvent.setup()
    renderApp("/gestion/solicitudes/r1")
    await reject(u)
    const next = await screen.findByRole("link", { name: /Siguiente solicitud que te toca \(RES-0002\)/ })
    expect(fn.mock.calls.some((c) => String(c[0]).includes("/staff/requests?") && String(c[0]).includes("sort=due"))).toBe(true)
    expect(next).toHaveAttribute("href", "/gestion/solicitudes/r2")
    expect(screen.getAllByRole("link", { name: "Volver a la bandeja" })).toHaveLength(2)
  })

  it("sin más solicitudes avisa que no queda nada por atender", async () => {
    setup({
      "POST /staff/requests/r1/reject": rejected,
      "GET /staff/requests": { body: { items: [item()], total: 1, page: 1, page_size: 20 } },
    })
    const u = userEvent.setup()
    renderApp("/gestion/solicitudes/r1")
    await reject(u)
    expect(await screen.findByText("No te quedan solicitudes por atender.")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /Siguiente solicitud/ })).not.toBeInTheDocument()
  })

  it("el detalle muestra la tarjeta resumen", async () => {
    setup()
    renderApp("/gestion/solicitudes/r1")
    const summary = await screen.findByRole("region", { name: "Resumen" })
    expect(within(summary).getAllByText("Auditorio")[0]).toBeInTheDocument()
    expect(within(summary).getByText("20")).toBeInTheDocument()
    expect(within(summary).getByText(/Ana Pérez/)).toBeInTheDocument()
  })
})

describe("contadores de la bandeja", () => {
  it("agrupa urgentes, en trámite y finalizadas, y cada contador sigue filtrando", async () => {
    setup()
    const u = userEvent.setup()
    renderApp("/gestion")
    const urgent = await screen.findByRole("group", { name: "Urgentes" })
    expect(within(urgent).getByRole("button", { name: /Te toca/ })).toBeInTheDocument()
    expect(within(urgent).getByRole("button", { name: /Vencidas/ })).toBeInTheDocument()
    const active = screen.getByRole("group", { name: "En trámite" })
    expect(within(active).getAllByRole("button").map((b) => b.textContent)).toEqual(["3Pendiente", "1En revisión", "0Observada", "0Derivada a DELYC"])
    const final = screen.getByRole("group", { name: "Finalizadas" })
    expect(within(final).getAllByRole("button").map((b) => b.textContent)).toEqual(["0Aprobada", "0Rechazada", "0Cancelada"])
    await u.click(within(final).getByRole("button", { name: /Aprobada/ }))
    expect(within(final).getByRole("button", { name: /Aprobada/ })).toHaveAttribute("aria-pressed", "true")
  })
})

describe("tabla de la bandeja", () => {
  it("pone Plazo y Estado primero y usa columnas fijas sin desborde", async () => {
    setup()
    renderApp("/gestion")
    const region = await screen.findByRole("region", { name: "Tabla de solicitudes" })
    const headers = within(region).getAllByRole("columnheader").map((h) => h.textContent)
    expect(headers).toEqual(["Código", "Plazo", "Estado", "Solicitante", "Servicio", "Fechas", "Recibida"])
    expect(within(region).getByRole("table")).toHaveClass("table-fixed")
    const row = within(region).getByRole("link", { name: "RES-0001" }).closest("tr") as HTMLElement
    const cells = within(row).getAllByRole("cell")
    expect(cells[1]).toHaveTextContent("Vence en 2 h")
    expect(cells[2]).toHaveTextContent("Pendiente")
    expect(cells[3]).toHaveClass("whitespace-normal")
    expect(cells[3]).toHaveTextContent("Ana Pérez")
  })

  it("chip Externo sin repetir, servicio sin línea repetida y columna Recibida", async () => {
    // Hora fija (mediodía en Lima) para que "hace 12 min" no cruce la medianoche; solo se falsea Date.
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-15T17:00:00Z"))
    const created = new Date(Date.now() - 12 * 60000).toISOString()
    const list = [
      item({ requester_type: "EXTERNO", organization: "Externo", space: { id: "s2", code: "COC", name: "Cocina" } as never, service: "COCINA", created_at: created }),
      item({ id: "r2", code: "RES-0002", requester_type: "EXTERNO", organization: "Colegio Andino", created_at: "2020-01-01T15:00:00Z" }),
    ]
    setup({ "GET /staff/requests": { body: { items: list, total: 2, page: 1, page_size: 20 } } })
    renderApp("/gestion")
    const region = await screen.findByRole("region", { name: "Tabla de solicitudes" })
    const row1 = within(region).getByRole("link", { name: "RES-0001" }).closest("tr") as HTMLElement
    const c1 = within(row1).getAllByRole("cell")
    expect(within(c1[3]).getByText("Externo")).toBeInTheDocument()
    expect(c1[3]).not.toHaveTextContent(/Externo.*Externo/)
    expect(c1[4].textContent).toBe("Cocina")
    expect(c1[6]).toHaveTextContent("hace 12 min")
    const row2 = within(region).getByRole("link", { name: "RES-0002" }).closest("tr") as HTMLElement
    const c2 = within(row2).getAllByRole("cell")
    expect(c2[3]).toHaveTextContent("Colegio Andino")
    expect(c2[6]).toHaveTextContent("mié 1 ene, 10:00")
    expect(c2[6]).not.toHaveTextContent("hace")
  })

  it("la fila completa abre el detalle", async () => {
    setup()
    const u = userEvent.setup()
    renderApp("/gestion")
    const region = await screen.findByRole("region", { name: "Tabla de solicitudes" })
    const row = within(region).getByRole("link", { name: "RES-0001" }).closest("tr") as HTMLElement
    await u.click(within(row).getByText("Ana Pérez"))
    expect(await screen.findByRole("region", { name: "Resumen" })).toBeInTheDocument()
  })
})

describe("orden de la bandeja", () => {
  const requested = (fn: ReturnType<typeof setup>) => fn.mock.calls.map((c) => String(c[0])).filter((u) => u.includes("/staff/requests?"))

  it("el selector se sincroniza con la URL, vuelve a la página 1 y envía sort", async () => {
    const fn = setup({ "GET /staff/requests": { body: { items: [item()], total: 50, page: 2, page_size: 20 } } })
    const u = userEvent.setup()
    renderApp("/gestion?page=2")
    const select = await screen.findByRole("combobox", { name: "Ordenar por" })
    expect(select).toHaveValue("recent")
    expect(requested(fn).every((url) => !url.includes("sort="))).toBe(true)
    await u.selectOptions(select, "due")
    await waitFor(() => expect(requested(fn).some((url) => url.includes("sort=due") && !url.includes("page="))).toBe(true))
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("due")
  })

  it("filtros: sort=due se lee y se escribe; recent se omite", () => {
    expect(filtersFromParams(new URLSearchParams("sort=due")).sort).toBe("due")
    expect(filtersFromParams(new URLSearchParams("sort=x")).sort).toBe("recent")
    expect(filtersToParams(filtersFromParams(new URLSearchParams("sort=due"))).get("sort")).toBe("due")
    expect(filtersToParams(filtersFromParams(new URLSearchParams(""))).has("sort")).toBe(false)
  })
})
