import { act, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { clearSession } from "@/shared/api/session"
import { apiError, mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"

const me = { id: "1", email: "ana@senasa.gob.pe", full_name: "Ana Pérez", roles: ["SOLICITANTE"], org_unit: null }
const guest = { email: "ext@correo.com", expires_at: "2030-01-01T00:00:00Z" }

const sessionHeaders = (kind: "user" | "guest", inMs: number) => ({
  "X-Session-Expires-At": new Date(Date.now() + inMs).toISOString(),
  "X-Session-Kind": kind,
})

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  clearSession()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("aviso y vencimiento de sesión", () => {
  it("avisa 2 min antes y 'Seguir conectado' vuelve a consultar /auth/me", async () => {
    const headers = sessionHeaders("user", 10 * 60_000)
    mockApi({ "GET /auth/me": { body: me, headers } })
    renderApp("/app")
    await screen.findByText("Ana Pérez", { exact: false })
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    // Pasan 8 min: faltan 2 → confirma con el servidor y abre el diálogo.
    // El servidor confirma (sin renovar) que sigue venciendo en ~2 min.
    await act(() => vi.advanceTimersByTimeAsync(8 * 60_000))
    const dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent("Tu sesión está por vencer")
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const renewMock = mockApi({ "GET /auth/me": { body: me, headers: sessionHeaders("user", 30 * 60_000) } })
    await user.click(screen.getByRole("button", { name: "Seguir conectado" }))
    expect(renewMock).toHaveBeenCalled()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("al vencer limpia y redirige a /ingresar?motivo=expirada con aviso", async () => {
    mockApi({ "GET /auth/me": { body: me, headers: sessionHeaders("user", 60_000) } })
    renderApp("/app")
    await screen.findByText("Ana Pérez", { exact: false })
    mockApi({ "GET /auth/me": apiError(401, "SESSION_EXPIRED") })
    await act(() => vi.advanceTimersByTimeAsync(61_000))
    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument()
    expect(screen.getByText("Tu sesión venció por inactividad. Vuelve a ingresar.")).toBeInTheDocument()
  })

  it("el invitado ve 'Cerrar sesión' y llama a /guest/logout", async () => {
    const fetchMock = mockApi({
      "GET /guest/me": { body: guest, headers: sessionHeaders("guest", 30 * 60_000) },
      "POST /guest/logout": { status: 204 },
    })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderApp("/consultar")
    await user.click(await screen.findByRole("button", { name: /Menú de usuario/ }))
    await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }))
    await vi.waitFor(() =>
      expect(fetchMock.mock.calls.some(([url, init]) => url === "/api/guest/logout" && init?.method === "POST")).toBe(true),
    )
  })

  it("el invitado vencido vuelve a /consultar con aviso", async () => {
    mockApi({ "GET /guest/me": { body: guest, headers: sessionHeaders("guest", 60_000) } })
    renderApp("/consultar")
    await screen.findByText(/Verificado:/)
    mockApi({ "GET /guest/me": apiError(401, "SESSION_EXPIRED") })
    await act(() => vi.advanceTimersByTimeAsync(61_000))
    expect(await screen.findByText(/Por seguridad, tu sesión venció/)).toBeInTheDocument()
  })
})
