import { afterEach, vi } from "vitest"
import { ApiError, apiFetch } from "./client"

afterEach(() => vi.unstubAllGlobals())

describe("apiFetch", () => {
  it("convierte el error del backend en ApiError", async () => {
    const body = { error: { code: "SPACE_NOT_FOUND", message: "El espacio no existe", details: { id: "x" } } }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 404 })))
    const err = await apiFetch("/spaces/x").catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 404, code: "SPACE_NOT_FOUND", message: "El espacio no existe", details: { id: "x" } })
  })

  it("usa UNKNOWN si el error no tiene el formato esperado", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })))
    await expect(apiFetch("/x")).rejects.toMatchObject({ status: 500, code: "UNKNOWN" })
  })

  it("usa NETWORK_ERROR si falla la conexión", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fail")))
    await expect(apiFetch("/x")).rejects.toMatchObject({ code: "NETWORK_ERROR" })
  })

  it("envía credenciales y devuelve JSON", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok" }), { status: 200 }))
    vi.stubGlobal("fetch", f)
    await expect(apiFetch("/health")).resolves.toEqual({ status: "ok" })
    expect(f).toHaveBeenCalledWith("/api/health", expect.objectContaining({ credentials: "include" }))
  })
})
