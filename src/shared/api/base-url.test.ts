import { API_BASE } from "./client"

describe("API_BASE", () => {
  it("es la ruta relativa /api (mismo origen, sin variable de entorno)", () => {
    expect(API_BASE).toBe("/api")
  })
})
