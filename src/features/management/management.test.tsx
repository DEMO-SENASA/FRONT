import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { MeOut, SpaceAdminOut, SpaceOut, StaffRequestDetailOut } from "@/shared/api/types"
import { scheduleSlots } from "@/features/staff/schedule-slots"
import { mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import { blockSchema, settingSchema, spaceSchema } from "./schemas"

afterEach(() => vi.unstubAllGlobals())

const me = (...roles: string[]): MeOut => ({ id: "1", email: "a@senasa.gob.pe", full_name: "Ana", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE", ...roles] })
const bodyOf = (fetchMock: ReturnType<typeof mockApi>, method: string, path: string) => {
  const call = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith(path) && init?.method === method)
  return call ? JSON.parse(String(call[1]?.body)) : undefined
}

describe("navegación de gestión por rol", () => {
  it("el revisor no ve Parámetros, Espacios ni Unidades, pero sí Bloqueos", async () => {
    mockApi({ "GET /auth/me": { body: me("REVISOR") } })
    renderApp("/gestion")
    await screen.findAllByRole("link", { name: "Calendario" })
    expect(screen.getAllByRole("link", { name: "Bloqueos" }).length).toBeGreaterThan(0)
    for (const name of ["Parámetros", "Espacios", "Unidades", "Usuarios", "Auditoría"]) expect(screen.queryByRole("link", { name })).not.toBeInTheDocument()
  })

  it("el aprobador no ve Bloqueos", async () => {
    mockApi({ "GET /auth/me": { body: me("APROBADOR") } })
    renderApp("/gestion")
    await screen.findAllByRole("link", { name: "Calendario" })
    expect(screen.queryByRole("link", { name: "Bloqueos" })).not.toBeInTheDocument()
  })

  it("el administrador ve todo", async () => {
    mockApi({ "GET /auth/me": { body: me("ADMIN") } })
    renderApp("/gestion")
    await screen.findAllByRole("link", { name: "Calendario" })
    for (const name of ["Bandeja", "Bloqueos", "Espacios", "Unidades", "Usuarios", "Parámetros", "Auditoría"])
      expect(screen.getAllByRole("link", { name }).length).toBeGreaterThan(0)
  })

  it("agrupa el menú en Operación y Configuración y muestra el contador «te toca»", async () => {
    mockApi({
      "GET /auth/me": { body: me("ADMIN") },
      "GET /staff/requests/counters": { body: { by_status: {}, overdue: 0, mine_to_act: 5 } },
    })
    renderApp("/gestion")
    const nav = await screen.findByRole("navigation", { name: "Gestión" })
    await within(nav).findByLabelText("5 te tocan")
    const operation = within(nav).getByRole("group", { name: "Operación" })
    const config = within(nav).getByRole("group", { name: "Configuración" })
    expect(within(operation).getAllByRole("link").map((l) => l.textContent)).toEqual(["Bandeja5", "Calendario", "Bloqueos"])
    expect(within(config).getAllByRole("link").map((l) => l.textContent)).toEqual(["Espacios", "Unidades", "Usuarios", "Parámetros", "Auditoría"])
    expect(screen.getAllByRole("link", { name: "Mis solicitudes" }).length).toBeGreaterThan(0)
  })

  it("un revisor solo ve el grupo Operación", async () => {
    mockApi({ "GET /auth/me": { body: me("REVISOR") } })
    renderApp("/gestion")
    const nav = await screen.findByRole("navigation", { name: "Gestión" })
    expect(within(nav).getByRole("group", { name: "Operación" })).toBeInTheDocument()
    expect(within(nav).queryByRole("group", { name: "Configuración" })).not.toBeInTheDocument()
  })

  it("un revisor que entra a /gestion/parametros recibe el aviso de permiso", async () => {
    mockApi({ "GET /auth/me": { body: me("REVISOR") } })
    renderApp("/gestion/parametros")
    expect(await screen.findByText("No tienes permiso para ver esta sección.")).toBeInTheDocument()
  })
})

const adminSpace = (over: Partial<SpaceAdminOut>): SpaceAdminOut =>
  ({ id: "x", code: "X", name: "X", service: "AUDITORIO", capacity: null, allow_external: true, active: true, open_time: null, close_time: null, ...over }) as SpaceAdminOut

describe("correo de cancelación extraordinaria", () => {
  const setting = { key: "extraordinary_cancel_email", value: "", description: "", updated_by: null, updated_at: "2027-03-01T00:00:00Z" }

  it("valida el formato y permite dejarlo vacío", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me("ADMIN") },
      "GET /admin/settings": { body: [setting] },
      "PUT /admin/settings/extraordinary_cancel_email": (body) => ({ body: { ...setting, value: (body as { value: string }).value } }),
    })
    const user = userEvent.setup()
    renderApp("/gestion/parametros")
    const field = await screen.findByLabelText("Correo para cancelaciones extraordinarias")
    expect(screen.getByText("Se muestra al solicitante cuando ya no puede cancelar en el sistema.")).toBeInTheDocument()
    await user.type(field, "no-es-correo")
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    expect(await screen.findByText("Indica un correo válido.")).toBeInTheDocument()
    expect(bodyOf(fetchMock, "PUT", "/admin/settings/extraordinary_cancel_email")).toBeUndefined()
    await user.clear(field)
    await user.type(field, "gestion@senasa.gob.pe")
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    await waitFor(() => expect(bodyOf(fetchMock, "PUT", "/admin/settings/extraordinary_cancel_email")).toEqual({ value: "gestion@senasa.gob.pe" }))
  })

  it("el esquema acepta vacío y rechaza formatos inválidos", () => {
    const schema = settingSchema("email")
    expect(schema.safeParse({ value: "" }).success).toBe(true)
    expect(schema.safeParse({ value: "a@b" }).success).toBe(false)
    expect(schema.safeParse({ value: "gestion@senasa.gob.pe" }).success).toBe(true)
  })
})

describe("espacios", () => {
  const spaces = [
    adminSpace({ id: "a", code: "AUD", name: "Auditorio" }),
    adminSpace({ id: "h1", code: "HAB-201", name: "Habitación 201", service: "HOSPEDAJE", capacity: 2 }),
    adminSpace({ id: "h2", code: "HAB-202", name: "Habitación 202", service: "HOSPEDAJE", capacity: 2 }),
  ]

  it("agrupa las habitaciones, filtra por servicio y rotula «Sin límite»", async () => {
    mockApi({ "GET /auth/me": { body: me("ADMIN") }, "GET /admin/spaces": { body: spaces } })
    const user = userEvent.setup()
    renderApp("/gestion/espacios")
    expect(await screen.findByRole("button", { name: "Editar Auditorio" })).toBeInTheDocument()
    expect(screen.getByText("Sin límite")).toBeInTheDocument()
    expect(screen.queryByText("Habitación 201")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Habitaciones \(2\)/ }))
    expect(screen.getByText("Habitación 201")).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText("Servicio"), "AUDITORIO")
    expect(screen.queryByText("Habitación 201")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Editar Auditorio" })).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText("Servicio"), "HOSPEDAJE")
    expect(screen.getByText("Habitación 202")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Editar Auditorio" })).not.toBeInTheDocument()
  })
})

describe("bloqueos", () => {
  it("sin bloqueos explica qué son y ofrece crear el primero", async () => {
    mockApi({ "GET /auth/me": { body: me("REVISOR") }, "GET /spaces": { body: [] }, "GET /staff/blocks": { body: [] } })
    const user = userEvent.setup()
    renderApp("/gestion/bloqueos")
    expect(await screen.findByText("No hay bloqueos registrados.")).toBeInTheDocument()
    expect(screen.getByText(/cierra un espacio por mantenimiento/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Nuevo bloqueo" }))
    expect(await screen.findByRole("dialog")).toBeInTheDocument()
  })

  it("exige que el fin sea posterior al inicio y luego muestra las solicitudes afectadas", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me("REVISOR") },
      "GET /spaces": { body: [] },
      "GET /staff/blocks": { body: [] },
      "POST /staff/blocks": {
        status: 201,
        body: { id: "b1", space_id: null, start_at: "2027-03-20T13:00:00Z", end_at: "2027-03-20T15:00:00Z", reason: "Fumigación", created_by: null, created_at: "2027-03-01T00:00:00Z", affected_requests: ["RES-0007"] },
      },
    })
    const user = userEvent.setup()
    renderApp("/gestion/bloqueos")
    await user.click(await screen.findByRole("button", { name: "Nuevo bloqueo" }))
    fireEvent.change(screen.getByLabelText("Inicio"), { target: { value: "2027-03-20T10:00" } })
    fireEvent.change(screen.getByLabelText("Fin"), { target: { value: "2027-03-20T09:00" } })
    await user.type(screen.getByLabelText("Motivo"), "Fumigación")
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    expect(await screen.findByText("El fin debe ser posterior al inicio.")).toBeInTheDocument()
    expect(bodyOf(fetchMock, "POST", "/staff/blocks")).toBeUndefined()

    fireEvent.change(screen.getByLabelText("Fin"), { target: { value: "2027-03-20T12:00" } })
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    expect(await screen.findByText(/Solicitudes afectadas \(1\): RES-0007/)).toBeInTheDocument()
    expect(bodyOf(fetchMock, "POST", "/staff/blocks")).toMatchObject({ space_id: null, start_at: "2027-03-20T10:00:00-05:00", end_at: "2027-03-20T12:00:00-05:00" })
  })

  it("pide confirmación antes de eliminar", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me("ADMIN") },
      "GET /spaces": { body: [] },
      "GET /staff/blocks": { body: [{ id: "b1", space_id: null, start_at: "2027-03-20T13:00:00Z", end_at: "2027-03-20T15:00:00Z", reason: "Fumigación", created_by: null, created_at: "2027-03-01T00:00:00Z" }] },
      "DELETE /staff/blocks/b1": { status: 204 },
    })
    const user = userEvent.setup()
    renderApp("/gestion/bloqueos")
    await user.click(await screen.findByRole("button", { name: "Eliminar bloqueo: Fumigación" }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false)
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" }))
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(true))
  })

  it("el esquema valida el rango", () => {
    const base = { spaceId: "", reason: "Obra civil" }
    expect(blockSchema.safeParse({ ...base, start: "2027-03-20T10:00", end: "2027-03-20T10:00" }).success).toBe(false)
    expect(blockSchema.safeParse({ ...base, start: "2027-03-20T10:00", end: "2027-03-21T08:00" }).success).toBe(true)
  })
})

describe("parámetros", () => {
  const settings = [
    { key: "response_sla_minutes", value: 180, description: "", updated_by: null, updated_at: "2027-03-01T00:00:00Z" },
    { key: "default_open_time", value: "08:00", description: "", updated_by: null, updated_at: "2027-03-01T00:00:00Z" },
  ]

  it("rechaza valores no válidos y guarda el valor legible en minutos", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me("ADMIN") },
      "GET /admin/settings": { body: settings },
      "PUT /admin/settings/response_sla_minutes": { body: { ...settings[0], value: 240 } },
    })
    const user = userEvent.setup()
    renderApp("/gestion/parametros")
    const field = await screen.findByLabelText("Plazo de respuesta (minutos)")
    expect(screen.getByText(/Equivale a 3 h/)).toBeInTheDocument()
    await user.clear(field)
    await user.type(field, "-5")
    await user.click(screen.getAllByRole("button", { name: "Guardar" })[0] as HTMLElement)
    expect(await screen.findByText("Indica un número entero mayor o igual a 0.")).toBeInTheDocument()
    expect(bodyOf(fetchMock, "PUT", "/admin/settings/response_sla_minutes")).toBeUndefined()

    await user.clear(field)
    await user.type(field, "240")
    expect(screen.getByText(/Equivale a 4 h/)).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: "Guardar" })[0] as HTMLElement)
    await waitFor(() => expect(bodyOf(fetchMock, "PUT", "/admin/settings/response_sla_minutes")).toEqual({ value: 240 }))
  })
})

describe("espacios", () => {
  const form = { name: "Auditorio", description: "", location: "", photoUrl: "", capacity: "", allowExternal: true, active: true, openTime: "", closeTime: "", minAdvance: "", responseSla: "", cancelMin: "" }
  it("valida horario, capacidad de plazas y foto", () => {
    expect(spaceSchema(false).safeParse(form).success).toBe(true)
    expect(spaceSchema(true).safeParse(form).success).toBe(false)
    expect(spaceSchema(false).safeParse({ ...form, openTime: "10:00", closeTime: "09:00" }).success).toBe(false)
    expect(spaceSchema(false).safeParse({ ...form, photoUrl: "foto" }).success).toBe(false)
  })
})

describe("reprogramar: horas del espacio", () => {
  const req = { space: { id: "s1" }, items: [{ space: { id: "s1" } }] } as unknown as StaffRequestDetailOut
  const catalog = [{ id: "s1", open_time: "09:00:00", close_time: "18:00:00" }] as SpaceOut[]
  it("usa el horario del espacio y, sin catálogo, el general", () => {
    const slots = scheduleSlots(req, catalog)
    expect(slots[0]).toBe("09:00")
    expect(slots.at(-1)).toBe("18:00")
    expect(scheduleSlots(req, [])[0]).toBe("08:00")
  })
})
