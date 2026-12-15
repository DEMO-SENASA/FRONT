import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { clearSession } from "@/shared/api/session"
import { apiError, mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"

const guest = { email: "ext@correo.com", expires_at: "2030-01-01T00:00:00Z" }
const me = { id: "1", email: "ana@senasa.gob.pe", full_name: "Ana Pérez", roles: ["SOLICITANTE"], org_unit: null }

afterEach(() => {
  clearSession()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("cerrar sesión actualiza la barra superior sin recargar", () => {
  it("invitado: el correo desaparece y aparece Ingresar", async () => {
    mockApi({ "GET /guest/me": { body: guest }, "POST /guest/logout": { status: 204 } })
    const user = userEvent.setup()
    renderApp("/")
    await user.click(await screen.findByRole("button", { name: /Menú de usuario: ext@correo.com/ }))
    await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }))
    await waitFor(() => expect(screen.queryByRole("button", { name: /Menú de usuario/ })).not.toBeInTheDocument())
    expect(screen.queryByText("ext@correo.com")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Ingresar/ })).toBeInTheDocument()
  })

  it("interno: al cerrar sesión en una página pública ya no aparece su nombre", async () => {
    mockApi({ "GET /auth/me": { body: me }, "POST /auth/logout": { status: 204 } })
    const user = userEvent.setup()
    renderApp("/")
    await user.click(await screen.findByRole("button", { name: /Menú de usuario: Ana Pérez/ }))
    await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }))
    await waitFor(() => expect(screen.queryByText("Ana Pérez")).not.toBeInTheDocument())
    expect(screen.queryByRole("button", { name: /Menú de usuario/ })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Ingresar/ })).toBeInTheDocument()
  })

  it("vencimiento de invitado en /consultar: el menú deja de mostrar el correo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const headers = {
      "X-Session-Expires-At": new Date(Date.now() + 60_000).toISOString(),
      "X-Session-Kind": "guest",
    }
    mockApi({ "GET /guest/me": { body: guest, headers } })
    renderApp("/consultar")
    await screen.findByRole("button", { name: /Menú de usuario: ext@correo.com/ })
    mockApi({ "GET /guest/me": apiError(401, "SESSION_EXPIRED") })
    await act(() => vi.advanceTimersByTimeAsync(61_000))
    await screen.findByText(/Por seguridad, tu sesión venció/)
    expect(screen.queryByRole("button", { name: /Menú de usuario/ })).not.toBeInTheDocument()
    expect(screen.queryByText("ext@correo.com")).not.toBeInTheDocument()
  })
})
