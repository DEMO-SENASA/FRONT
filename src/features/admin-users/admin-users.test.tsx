import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { apiError, mockApi, type ApiMocks } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import type { UserAdminOut } from "@/shared/api/types"

afterEach(() => vi.unstubAllGlobals())

const admin = {
  id: "9",
  email: "root@senasa.gob.pe",
  full_name: "Root Admin",
  org_unit: null,
  position: null,
  phone: null,
  roles: ["SOLICITANTE", "ADMIN"],
}
const user = (over: Partial<UserAdminOut>): UserAdminOut => ({
  id: "1",
  email: "ana@senasa.gob.pe",
  full_name: "Ana Pérez",
  org_unit: { id: "u1", code: "OTI", name: "Oficina de TI" },
  position: null,
  phone: null,
  status: "ACTIVE",
  roles: ["SOLICITANTE", "REVISOR"],
  last_login_at: "2026-01-15T15:30:00Z",
  created_at: "2026-01-01T00:00:00Z",
  ...over,
})
const page = (items: UserAdminOut[]) => ({ body: { items, total: items.length, page: 1, page_size: 20 } })
const setup = (extra: ApiMocks = {}, items = [user({}), user({ id: "2", full_name: "Beto Ruiz", email: "beto@senasa.gob.pe", status: "PENDING_ACTIVATION", last_login_at: null })]) =>
  mockApi({ "GET /auth/me": { body: admin }, "GET /admin/users": page(items), ...extra })

describe("usuarios", () => {
  it("renderiza las filas con estado y fecha en hora de Lima", async () => {
    setup()
    renderApp("/gestion/usuarios")
    const row = (await screen.findByText("Ana Pérez")).closest("tr")!
    expect(within(row).getByText("Oficina de TI")).toBeInTheDocument()
    expect(within(row).getByText("Activo")).toBeInTheDocument()
    expect(within(row).getByText(/10:30/)).toBeInTheDocument()
    expect(screen.getByText("Pendiente", { selector: "span" })).toBeInTheDocument()
    expect(screen.getByText(/2 usuarios/)).toBeInTheDocument()
  })

  it("el filtro por rol llama con role=", async () => {
    const fetchMock = setup()
    const u = userEvent.setup()
    renderApp("/gestion/usuarios")
    await screen.findByText("Ana Pérez")
    await u.selectOptions(screen.getByLabelText("Rol"), "REVISOR")
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("role=REVISOR"))).toBe(true))
  })

  it("editar roles envía PUT con SOLICITANTE incluido", async () => {
    let sent: unknown
    setup({ "PUT /admin/users/1/roles": (body) => ((sent = body), { body: user({ roles: ["SOLICITANTE", "REVISOR", "APROBADOR"] }) }) })
    const u = userEvent.setup()
    renderApp("/gestion/usuarios")
    await screen.findByText("Ana Pérez")
    await u.click(screen.getByRole("button", { name: "Acciones para Ana Pérez" }))
    await u.click(await screen.findByRole("menuitem", { name: "Editar roles" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByRole("checkbox", { name: "Solicitante" })).toBeDisabled()
    await u.click(within(dialog).getByRole("checkbox", { name: "Aprobador" }))
    await u.click(within(dialog).getByRole("button", { name: "Guardar" }))
    await waitFor(() => expect(sent).toEqual({ roles: ["SOLICITANTE", "REVISOR", "APROBADOR"] }))
  })

  it("muestra el 409 CANNOT_REMOVE_OWN_ADMIN", async () => {
    setup(
      { "PUT /admin/users/9/roles": apiError(409, "CANNOT_REMOVE_OWN_ADMIN") },
      [user({ id: "9", full_name: "Root Admin", email: "root@senasa.gob.pe", roles: ["SOLICITANTE", "ADMIN"] })],
    )
    const u = userEvent.setup()
    renderApp("/gestion/usuarios")
    await screen.findByText("Root Admin", { selector: "td" })
    await u.click(screen.getByRole("button", { name: "Acciones para Root Admin" }))
    await u.click(await screen.findByRole("menuitem", { name: "Editar roles" }))
    const dialog = await screen.findByRole("dialog")
    await u.click(within(dialog).getByRole("checkbox", { name: "Administrador" }))
    await u.click(within(dialog).getByRole("button", { name: "Guardar" }))
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("No puedes quitarte a ti mismo")
  })
})
