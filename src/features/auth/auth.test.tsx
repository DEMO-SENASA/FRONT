import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { apiError, mockApi } from "@/test/mock-api"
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

async function fillLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Correo institucional"), "ana@senasa.gob.pe")
  await user.type(screen.getByLabelText("Contraseña"), "Clave12345")
  await user.click(screen.getByRole("button", { name: "Ingresar" }))
}

describe("login", () => {
  it("muestra errores de validación", async () => {
    mockApi({})
    const user = userEvent.setup()
    renderApp("/ingresar")
    await user.click(screen.getByRole("button", { name: "Ingresar" }))
    expect(await screen.findByText("Ingresa tu correo.")).toBeInTheDocument()
    expect(screen.getByText("Ingresa tu contraseña.")).toBeInTheDocument()
    expect(screen.getByLabelText("Correo institucional")).toHaveAttribute("aria-invalid", "true")
  })

  it("mapea INVALID_CREDENTIALS", async () => {
    mockApi({ "POST /auth/login": apiError(401, "INVALID_CREDENTIALS") })
    const user = userEvent.setup()
    renderApp("/ingresar")
    await fillLogin(user)
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos.")
  })

  it("mapea ACCOUNT_LOCKED con los minutos", async () => {
    mockApi({ "POST /auth/login": apiError(423, "ACCOUNT_LOCKED", "x", { minutes_remaining: 12 }) })
    const user = userEvent.setup()
    renderApp("/ingresar")
    await fillLogin(user)
    expect(await screen.findByRole("alert")).toHaveTextContent("12 minutos")
  })

  it("redirige según el rol", async () => {
    mockApi({ "POST /auth/login": { body: me(["SOLICITANTE"]) } })
    const user = userEvent.setup()
    const view = renderApp("/ingresar")
    await fillLogin(user)
    expect(await screen.findByRole("heading", { name: "Mis solicitudes" })).toBeInTheDocument()
    view.unmount()

    mockApi({ "POST /auth/login": { body: me(["REVISOR"]) } })
    renderApp("/ingresar")
    await fillLogin(user)
    expect(await screen.findByRole("heading", { name: "Bandeja" })).toBeInTheDocument()
  })

  it("respeta next interno", async () => {
    mockApi({ "POST /auth/login": { body: me(["SOLICITANTE"]) } })
    const user = userEvent.setup()
    renderApp("/ingresar?next=/app/nueva")
    await fillLogin(user)
    expect(await screen.findByRole("heading", { name: "Nueva solicitud" })).toBeInTheDocument()
  })

  it("ignora next externo", async () => {
    mockApi({ "POST /auth/login": { body: me(["SOLICITANTE"]) } })
    const user = userEvent.setup()
    renderApp("/ingresar?next=//evil.com")
    await fillLogin(user)
    expect(await screen.findByRole("heading", { name: "Mis solicitudes" })).toBeInTheDocument()
  })
})

describe("guardas", () => {
  it("RequireAuth redirige a /ingresar", async () => {
    mockApi({})
    renderApp("/app/nueva")
    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument()
  })

  it("RequireRoles muestra aviso sin permiso", async () => {
    mockApi({ "GET /auth/me": { body: me(["SOLICITANTE"]) } })
    renderApp("/gestion")
    expect(await screen.findByText("No tienes permiso para ver esta sección.")).toBeInTheDocument()
  })

  it("usuarios exige ADMIN", async () => {
    mockApi({ "GET /auth/me": { body: me(["REVISOR"]) } })
    renderApp("/gestion/usuarios")
    expect(await screen.findByText("No tienes permiso para ver esta sección.")).toBeInTheDocument()
  })

  it("ADMIN entra a usuarios y el menú de usuario ofrece Cerrar sesión", async () => {
    mockApi({ "GET /auth/me": { body: me(["ADMIN"]) } })
    renderApp("/gestion/usuarios")
    expect(await screen.findByRole("heading", { name: "Usuarios" })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole("button", { name: /Menú de usuario/ }))
    expect(await screen.findByRole("menuitem", { name: "Cerrar sesión" })).toBeInTheDocument()
  })
})

describe("activar", () => {
  it("sin token muestra enlace inválido", () => {
    mockApi({})
    renderApp("/activar")
    expect(screen.getByText("Enlace no válido")).toBeInTheDocument()
  })

  it("pide contraseña ante PASSWORD_REQUIRED y reintenta con ella", async () => {
    const calls: unknown[] = []
    mockApi({
      "POST /auth/activate": (body) => {
        calls.push(body)
        return calls.length === 1 ? apiError(422, "PASSWORD_REQUIRED") : { status: 204 }
      },
    })
    const user = userEvent.setup()
    renderApp("/activar?token=abc")
    await user.click(screen.getByRole("button", { name: "Activar cuenta" }))
    await user.type(await screen.findByLabelText("Contraseña"), "Clave12345")
    await user.type(screen.getByLabelText("Confirmar contraseña"), "Clave12345")
    await user.click(screen.getByRole("button", { name: "Activar cuenta" }))
    expect(await screen.findByText("Cuenta activada")).toBeInTheDocument()
    expect(calls).toEqual([{ token: "abc" }, { token: "abc", password: "Clave12345" }])
  })

  it("TOKEN_INVALID ofrece volver a registrarse", async () => {
    mockApi({ "POST /auth/activate": apiError(400, "TOKEN_INVALID") })
    const user = userEvent.setup()
    renderApp("/activar?token=abc")
    await user.click(screen.getByRole("button", { name: "Activar cuenta" }))
    expect(await screen.findByRole("link", { name: /Crear cuenta/ })).toHaveAttribute("href", "/registro")
  })
})

describe("registro", () => {
  const units = [{ id: "u1", code: "OTI", name: "Oficina de TI" }]

  it("valida dominio y confirmación", async () => {
    mockApi({ "GET /org-units": { body: units } })
    const user = userEvent.setup()
    renderApp("/registro")
    await user.type(screen.getByLabelText("Nombre completo"), "Ana Pérez")
    await user.type(screen.getByLabelText("Correo institucional"), "ana@gmail.com")
    await user.type(screen.getByLabelText("Contraseña"), "Clave12345")
    await user.type(screen.getByLabelText("Confirmar contraseña"), "Otra123456")
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }))
    expect(await screen.findByText(/Usa tu correo institucional/)).toBeInTheDocument()
    expect(screen.getByText("Las contraseñas no coinciden.")).toBeInTheDocument()
    expect(screen.getByText("Selecciona tu unidad orgánica.")).toBeInTheDocument()
  })

  it("al registrar muestra la pantalla de revisar correo", async () => {
    const send = vi.fn((_body: unknown) => ({ status: 202, body: { message: "ok" } }))
    mockApi({ "GET /org-units": { body: units }, "POST /auth/register": send })
    const user = userEvent.setup()
    renderApp("/registro")
    await user.type(screen.getByLabelText("Nombre completo"), "Ana Pérez")
    await user.type(screen.getByLabelText("Correo institucional"), "ana@senasa.gob.pe")
    await waitFor(() => expect(screen.getByRole("option", { name: "Oficina de TI" })).toBeInTheDocument())
    await user.selectOptions(screen.getByLabelText("Unidad orgánica"), "u1")
    await user.type(screen.getByLabelText("Contraseña"), "Clave12345")
    await user.type(screen.getByLabelText("Confirmar contraseña"), "Clave12345")
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }))
    expect(await screen.findByText("Revisa tu correo institucional")).toBeInTheDocument()
    expect(send).toHaveBeenCalledWith({
      full_name: "Ana Pérez",
      email: "ana@senasa.gob.pe",
      org_unit_id: "u1",
      position: null,
      phone: null,
      password: "Clave12345",
    })
  })
})
