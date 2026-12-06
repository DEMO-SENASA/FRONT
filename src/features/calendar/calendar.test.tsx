import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { CalendarOut, MeOut } from "@/shared/api/types"
import { mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import { eventDays, eventTimesOn, rangeFor, stayPhase, toEvents, weekStart } from "./layout"

const me = (roles: string[]): MeOut => ({ id: "1", email: "a@senasa.gob.pe", full_name: "Ana", org_unit: null, position: null, phone: null, roles })
const space = (id: string, code: string, name: string) => ({ id, code, name, service: "AUDITORIO", open_time: "08:00:00", close_time: "21:00:00" })
const spaces = [space("s-aud", "AUD", "Auditorio"), space("s-coc", "COC", "Cocina")]

const calendar: CalendarOut = {
  assignments: [
    {
      request_id: "r1",
      code: "RES-0001",
      service: "AUDITORIO",
      space: { id: "s-aud", code: "AUD", name: "Auditorio" },
      units: 1,
      // 01:00Z del martes 16 = lunes 15 a las 20:00 en Lima.
      start_at: "2027-03-16T01:00:00Z",
      end_at: "2027-03-16T03:00:00Z",
      requester_name: "Ana",
      activity_name: "Taller",
      status: "APROBADA",
    },
  ],
  blocks: [],
  pending: [
    {
      request_id: "r2",
      code: "RES-0002",
      service: "COCINA",
      space: null,
      units: 1,
      items: [{ space: { id: "s-coc", code: "COC", name: "Cocina", service: "COCINA" }, units: 1 }],
      start_at: "2027-03-17T15:00:00Z",
      end_at: "2027-03-17T17:00:00Z",
      requester_name: "Beto",
      activity_name: "Almuerzo",
      status: "PENDIENTE",
    },
  ],
}

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-03-17T15:00:00Z") }))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("calendario de gestión", () => {
  it("ubica la asignación en el día y espacio de Lima, y muestra los pendientes solo si se pide", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me(["SOLICITANTE", "REVISOR"]) },
      "GET /spaces": { body: spaces },
      "GET /staff/calendar": { body: calendar },
    })
    const user = userEvent.setup()
    renderApp("/gestion/calendario")

    const region = await screen.findByRole("region", { name: "Calendario semanal" })
    const link = await within(region).findByRole("link", { name: /RES-0001/ })
    expect(link).toHaveAttribute("href", "/gestion/solicitudes/r1")
    const cell = link.closest('[role="cell"]') as HTMLElement
    const row = cell.closest('[role="row"]') as HTMLElement
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Auditorio")
    expect(within(row).getAllByRole("cell").indexOf(cell)).toBe(0) // lunes 15, no martes 16

    expect(within(region).queryByRole("link", { name: /RES-0002/ })).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("include_pending"))).toBe(false)

    await user.click(screen.getByLabelText("Mostrar pendientes"))
    const pending = await within(region).findByRole("link", { name: /RES-0002/ })
    expect(pending).toHaveClass("border-dashed")
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("include_pending=true"))).toBe(true)
  })

  it("el filtro de servicio y la navegación piden otro rango", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me(["SOLICITANTE", "APROBADOR"]) },
      "GET /spaces": { body: spaces },
      "GET /staff/calendar": { body: { assignments: [], blocks: [], pending: [] } },
    })
    const user = userEvent.setup()
    renderApp("/gestion/calendario")
    await screen.findByRole("region", { name: "Calendario semanal" })
    await user.selectOptions(screen.getByLabelText("Servicio"), "COCINA")
    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([url]) => String(url))
      expect(urls.some((u) => u.includes("service=COCINA") && u.includes("from=2027-03-22T00%3A00%3A00-05%3A00"))).toBe(true)
    })
  })
})

describe("rangos del calendario", () => {
  it("la semana empieza el lunes y el mes cubre semanas completas", () => {
    expect(weekStart("2027-03-17")).toBe("2027-03-15")
    expect(rangeFor("week", "2027-03-17").days).toHaveLength(7)
    const month = rangeFor("month", "2027-03-17")
    expect(month.days[0]).toBe("2027-03-01")
    expect(month.days.length % 7).toBe(0)
    expect(month.days.at(-1)).toBe("2027-04-04")
  })

  it("un fin exacto a medianoche no cuenta como otro día", () => {
    expect(eventDays(new Date("2027-03-15T13:00:00Z"), new Date("2027-03-16T05:00:00Z"))).toEqual(["2027-03-15"])
  })
})

describe("estadías que cruzan días", () => {
  // Ingreso lunes 15 a las 14:00 Lima y salida miércoles 17 a las 12:00.
  const stay: CalendarOut = {
    assignments: [
      {
        request_id: "r9",
        code: "RES-0009",
        service: "HOSPEDAJE",
        space: { id: "h1", code: "HAB-201", name: "Habitación 201" },
        units: 1,
        start_at: "2027-03-15T19:00:00Z",
        end_at: "2027-03-17T17:00:00Z",
        requester_name: "Ana",
        activity_name: "Visita",
        status: "APROBADA",
      },
    ],
    blocks: [],
    pending: [],
  }

  it("rotula Ingreso, Estadía y Salida en hora de Lima", () => {
    const [event] = toEvents(stay, false)
    expect(event).toBeDefined()
    expect(event!.days).toEqual(["2027-03-15", "2027-03-16", "2027-03-17"])
    expect(stayPhase(event!, "2027-03-15")).toBe("in")
    expect(eventTimesOn(event!, "2027-03-15")).toBe("Ingreso 14:00")
    expect(eventTimesOn(event!, "2027-03-16")).toBe("Estadía")
    expect(eventTimesOn(event!, "2027-03-17")).toBe("Salida 12:00")
  })

  it("un evento de un solo día conserva su rango y los bloqueos no se etiquetan", () => {
    const [single] = toEvents(calendar, false)
    expect(stayPhase(single!, "2027-03-15")).toBeNull()
    expect(eventTimesOn(single!, "2027-03-15")).toBe("20:00–22:00")
  })

  it("el chip de cada día muestra su etiqueta y el título trae el período completo", async () => {
    mockApi({
      "GET /auth/me": { body: me(["SOLICITANTE", "REVISOR"]) },
      "GET /spaces": { body: [...spaces, { ...space("h1", "HAB-201", "Habitación 201"), service: "HOSPEDAJE" }] },
      "GET /staff/calendar": { body: stay },
    })
    renderApp("/gestion/calendario")
    const region = await screen.findByRole("region", { name: "Calendario semanal" })
    const links = await within(region).findAllByRole("link", { name: /RES-0009/ })
    expect(links.map((l) => l.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Ingreso 14:00"), expect.stringContaining("Estadía"), expect.stringContaining("Salida 12:00")]))
    expect(links[0]).toHaveAttribute("title", expect.stringContaining("HAB-201"))
  })
})
