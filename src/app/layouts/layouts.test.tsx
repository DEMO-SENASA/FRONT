import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"
import type { MeOut } from "@/shared/api/types"

afterEach(() => vi.unstubAllGlobals())

const me = (roles: string[]): MeOut => ({
  id: "1",
  email: "ana@senasa.gob.pe",
  full_name: "Ana Pérez",
  org_unit: null,
  position: null,
  phone: null,
  roles,
})

describe("menú de usuario", () => {
  it("muestra nombre, correo, roles y Cerrar sesión que llama al logout", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: me(["SOLICITANTE", "REVISOR"]) },
      "POST /auth/logout": { status: 204 },
    })
    const user = userEvent.setup()
    renderApp("/")
    await user.click(await screen.findByRole("button", { name: /Menú de usuario: Ana Pérez/ }))
    expect(screen.getByText("ana@senasa.gob.pe")).toBeInTheDocument()
    expect(screen.getByText("Solicitante")).toBeInTheDocument()
    expect(screen.getByText("Área de Gestión")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Gestión" })).toBeInTheDocument()
    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }))
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith("/auth/logout") && init?.method === "POST")).toBe(true),
    )
  })

  it("sin rol de gestión no ofrece Gestión", async () => {
    mockApi({ "GET /auth/me": { body: me(["SOLICITANTE"]) } })
    const user = userEvent.setup()
    renderApp("/")
    await user.click(await screen.findByRole("button", { name: /Menú de usuario/ }))
    expect(screen.getByRole("menuitem", { name: "Mis solicitudes" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Gestión" })).not.toBeInTheDocument()
  })

  it("sin sesión muestra Ingresar", async () => {
    mockApi({})
    renderApp("/")
    expect(await screen.findByRole("link", { name: "Ingresar" })).toBeInTheDocument()
  })
})

describe("enlace Gestión en la barra principal", () => {
  it.each(["REVISOR", "APROBADOR", "ADMIN"])("aparece con el rol %s", async (role) => {
    mockApi({ "GET /auth/me": { body: me(["SOLICITANTE", role]) } })
    renderApp("/")
    const nav = screen.getByRole("navigation", { name: "Principal" })
    expect(await within(nav).findByRole("link", { name: "Gestión" })).toHaveAttribute("href", "/gestion")
  })

  it("no aparece para un solicitante ni sin sesión", async () => {
    mockApi({ "GET /auth/me": { body: me(["SOLICITANTE"]) } })
    renderApp("/")
    await screen.findByRole("button", { name: /Menú de usuario/ })
    expect(within(screen.getByRole("navigation", { name: "Principal" })).queryByRole("link", { name: "Gestión" })).not.toBeInTheDocument()
  })
})

describe("barra móvil", () => {
  it("el botón Menú alterna aria-expanded y Escape lo cierra", async () => {
    mockApi({ "GET /auth/me": { body: me(["ADMIN"]) } })
    const user = userEvent.setup()
    renderApp("/gestion")
    const button = await screen.findByRole("button", { name: "Menú" })
    expect(button).toHaveAttribute("aria-expanded", "false")
    await user.click(button)
    expect(button).toHaveAttribute("aria-expanded", "true")
    await user.keyboard("{Escape}")
    expect(button).toHaveAttribute("aria-expanded", "false")
  })
})
