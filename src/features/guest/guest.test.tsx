import { act, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { apiError, mockApi } from "@/test/mock-api"
import { renderApp } from "@/test/render-app"

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const session = { email: "ext@correo.com", expires_at: "2030-01-01T00:00:00Z" }
const noSession = { "GET /guest/me": apiError(401, "GUEST_UNAUTHENTICATED") }

async function sendEmail(user: ReturnType<typeof userEvent.setup>, email = "ext@correo.com") {
  await user.type(await screen.findByLabelText("Correo electrónico"), email)
  await user.click(screen.getByRole("button", { name: "Enviar código" }))
}

describe("solicitar como invitado", () => {
  it("completa el flujo correo, código y verificado", async () => {
    mockApi({
      ...noSession,
      "POST /guest/email-code": { status: 202, body: { message: "ok" } },
      "POST /guest/verify": { body: session },
    })
    const user = userEvent.setup()
    renderApp("/solicitar")
    expect(screen.getByRole("heading", { name: "Solicitar un espacio" })).toBeInTheDocument()
    await sendEmail(user)
    const code = await screen.findByLabelText("Código de verificación")
    expect(code).toHaveAttribute("inputmode", "numeric")
    expect(code).toHaveAttribute("autocomplete", "one-time-code")
    await user.type(code, "123456")
    await user.click(screen.getByRole("button", { name: "Verificar" }))
    expect(await screen.findByText(/Correo verificado:/)).toHaveTextContent("ext@correo.com")
    expect(screen.getByText("Aquí continuarás con el formulario de solicitud.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Usar otro correo" })).toBeInTheDocument()
  })

  it("muestra el paso verificado si ya hay sesión de invitado", async () => {
    mockApi({ "GET /guest/me": { body: session } })
    renderApp("/solicitar")
    expect(await screen.findByText(/Correo verificado:/)).toBeInTheDocument()
  })

  it("USE_INSTITUTIONAL_LOGIN ofrece un enlace a ingresar", async () => {
    mockApi({ ...noSession, "POST /guest/email-code": apiError(422, "USE_INSTITUTIONAL_LOGIN") })
    const user = userEvent.setup()
    renderApp("/solicitar")
    await sendEmail(user, "ana@senasa.gob.pe")
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent("cuenta institucional")
    expect(screen.getByRole("link", { name: "Ir a ingresar" })).toHaveAttribute("href", "/ingresar")
  })

  it("CODE_INVALID muestra el error", async () => {
    mockApi({
      ...noSession,
      "POST /guest/email-code": { status: 202, body: { message: "ok" } },
      "POST /guest/verify": apiError(400, "CODE_INVALID"),
    })
    const user = userEvent.setup()
    renderApp("/solicitar")
    await sendEmail(user)
    await user.type(await screen.findByLabelText("Código de verificación"), "000000")
    await user.click(screen.getByRole("button", { name: "Verificar" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("código es incorrecto")
  })

  it("deshabilita reenviar durante 60 s con cuenta regresiva", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mockApi({ ...noSession, "POST /guest/email-code": { status: 202, body: { message: "ok" } } })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderApp("/solicitar")
    await sendEmail(user)
    const resend = await screen.findByRole("button", { name: /Reenviar código/ })
    expect(resend).toBeDisabled()
    expect(resend).toHaveTextContent(/\(\d+ s\)/)
    for (let i = 0; i < 60; i++) await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByRole("button", { name: "Reenviar código" })).toBeEnabled()
  })

  it("el personal sin sesión va a ingresar con next", async () => {
    mockApi(noSession)
    renderApp("/solicitar")
    expect(await screen.findByRole("link", { name: "Ingresar y continuar" })).toHaveAttribute(
      "href",
      "/ingresar?next=%2Fapp%2Fnueva",
    )
  })
})
