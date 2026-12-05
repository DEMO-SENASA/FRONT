import { screen } from "@testing-library/react"
import { afterEach, beforeEach, vi } from "vitest"
import { renderApp } from "@/test/render-app"

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok", database: "ok" }), { status: 200 })),
  )
})
afterEach(() => vi.unstubAllGlobals())

describe("rutas", () => {
  it("muestra el título en /", async () => {
    renderApp("/")
    expect(screen.getByRole("heading", { level: 1, name: "Reserva de espacios SENASA" })).toBeInTheDocument()
    expect(await screen.findByText("Servicio disponible")).toBeInTheDocument()
  })

  it("muestra 404 en una ruta inexistente", () => {
    renderApp("/no-existe")
    expect(screen.getByRole("heading", { name: "Página no encontrada" })).toBeInTheDocument()
  })
})

describe("encabezado institucional", () => {
  it("muestra el nombre institucional y el logo en /", () => {
    renderApp("/")
    expect(screen.getByText("Servicio Nacional de Sanidad Agraria")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "SENASA - Servicio Nacional de Sanidad Agraria, Perú" })).toBeInTheDocument()
  })
})
