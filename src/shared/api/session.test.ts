import { afterEach, describe, expect, it } from "vitest"
import { apiError, mockApi } from "@/test/mock-api"
import { apiFetch } from "./client"
import { clearSession, getSession, markExpired } from "./session"

afterEach(clearSession)

const headers = { "X-Session-Expires-At": "2030-01-01T00:30:00Z", "X-Session-Kind": "user" }

describe("cliente HTTP y vencimiento de sesión", () => {
  it("guarda el vencimiento de las cabeceras X-Session-*", async () => {
    mockApi({ "GET /auth/me": { body: {}, headers } })
    await apiFetch("/auth/me")
    expect(getSession()).toMatchObject({ kind: "user", expiresAt: Date.parse("2030-01-01T00:30:00Z"), expired: null })
  })

  it("renew: false envía X-Session-Renew: 0", async () => {
    const fetchMock = mockApi({ "GET /auth/me": { body: {}, headers } })
    await apiFetch("/auth/me", { renew: false })
    const sent = new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers)
    expect(sent.get("X-Session-Renew")).toBe("0")
  })

  it("401 SESSION_EXPIRED marca la sesión como vencida", async () => {
    mockApi({ "GET /requests": apiError(401, "SESSION_EXPIRED") })
    await expect(apiFetch("/requests")).rejects.toMatchObject({ code: "SESSION_EXPIRED" })
    expect(getSession()).toMatchObject({ kind: null, expiresAt: null, expired: "user" })
  })

  it("401 UNAUTHENTICATED en /auth/me no marca vencida", async () => {
    markExpired("guest")
    clearSession()
    mockApi({ "GET /auth/me": apiError(401, "UNAUTHENTICATED") })
    await expect(apiFetch("/auth/me")).rejects.toBeDefined()
    expect(getSession().expired).toBeNull()
  })

  it("401 UNAUTHENTICATED en otra ruta con sesión conocida marca vencida", async () => {
    mockApi({ "GET /auth/me": { body: {}, headers }, "GET /requests": apiError(401, "UNAUTHENTICATED") })
    await apiFetch("/auth/me")
    await expect(apiFetch("/requests")).rejects.toBeDefined()
    expect(getSession().expired).toBe("user")
  })
})
