import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AuditPageOut, MeOut } from "@/shared/api/types"
import { mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import { describeChanges, formatAuditValue } from "./audit-format"

afterEach(() => vi.unstubAllGlobals())

const me = (...roles: string[]): MeOut => ({ id: "1", email: "a@senasa.gob.pe", full_name: "Ana", org_unit: null, position: null, phone: null, roles: ["SOLICITANTE", ...roles] })

const long = "x".repeat(200)
const page: AuditPageOut = {
  total: 3,
  page: 1,
  size: 20,
  items: [
    { id: "a1", created_at: "2027-03-15T14:00:00Z", actor_label: "Ana Admin", action: "SETTING_UPDATED", entity: "setting", entity_id: "response_sla_minutes", changes: { response_sla_minutes: { from: 180, to: 120 } } },
    { id: "a2", created_at: "2027-03-15T15:00:00Z", actor_label: "Ana Admin", action: "BLOCK_DELETED", entity: "block", entity_id: "12345678-aaaa-bbbb-cccc-1234567890ab", changes: { reason: { from: long, to: null }, is_active: { from: true, to: false } } },
    { id: "a3", created_at: "2027-03-15T16:00:00Z", actor_label: "Ana Admin", action: "USER_ROLES_CHANGED", entity: "user", entity_id: "99999999-aaaa-bbbb-cccc-1234567890ab", changes: { phone: { changed: true } } },
  ],
}

describe("auditoría", () => {
  it("formatea valores y cambios", () => {
    expect(formatAuditValue(true)).toBe("Sí")
    expect(formatAuditValue(null)).toBe("—")
    expect(describeChanges({ phone: { changed: true } })[0].full).toBe("Teléfono: modificado")
  })

  it("muestra acciones en español, cambios legibles y valores largos truncados", async () => {
    mockApi({ "GET /auth/me": { body: me("ADMIN") }, "GET /admin/audit": { body: page } })
    renderApp("/gestion/auditoria")
    expect((await screen.findAllByText("Plazo de respuesta (minutos): 180 → 120")).length).toBeGreaterThan(0)
    expect(screen.getAllByText("Bloqueo eliminado").length).toBeGreaterThan(1)
    expect(screen.getAllByText("Roles cambiados").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Plazo de respuesta (minutos): 180 → 120").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Teléfono: modificado").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Activo: Sí → No").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Bloqueo · 12345678").length).toBeGreaterThan(0)
    const truncated = screen.getAllByTitle(`Motivo: ${long} → —`)
    expect(truncated[0].textContent).toContain("…")
  })

  it("sincroniza filtros con la URL y los envía a la API", async () => {
    const fetchMock = mockApi({ "GET /auth/me": { body: me("ADMIN") }, "GET /admin/audit": { body: page } })
    renderApp("/gestion/auditoria?entidad=block&desde=2027-03-15&hasta=2027-03-15")
    await screen.findAllByText("Bloqueo · 12345678")
    expect(screen.getByLabelText("Entidad")).toHaveValue("block")
    expect(screen.getByLabelText("Desde")).toHaveValue("2027-03-15")
    const url = String(fetchMock.mock.calls.find(([u]) => String(u).includes("/admin/audit"))?.[0])
    expect(url).toContain("entity=block")
    expect(decodeURIComponent(url)).toContain("from=2027-03-15T00:00:00-05:00")
    expect(decodeURIComponent(url)).toContain("to=2027-03-16T00:00:00-05:00")

    await userEvent.selectOptions(screen.getByLabelText("Acción"), "BLOCK_DELETED")
    await waitFor(() => {
      const last = String(fetchMock.mock.calls.filter(([u]) => String(u).includes("/admin/audit")).at(-1)?.[0])
      expect(last).toContain("action=BLOCK_DELETED")
    })
    expect(screen.getByLabelText("Acción")).toHaveValue("BLOCK_DELETED")
  })

  it("muestra estado vacío", async () => {
    mockApi({ "GET /auth/me": { body: me("ADMIN") }, "GET /admin/audit": { body: { items: [], total: 0, page: 1, size: 20 } } })
    renderApp("/gestion/auditoria")
    expect(await screen.findByText("No hay registros con estos filtros.")).toBeInTheDocument()
  })

  it("el revisor no ve el enlace y la ruta lo bloquea", async () => {
    mockApi({ "GET /auth/me": { body: me("REVISOR") } })
    renderApp("/gestion/auditoria")
    expect(await screen.findByText("No tienes permiso para ver esta sección.")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Auditoría" })).not.toBeInTheDocument()
  })
})
