import { vi } from "vitest"

type Reply = { status?: number; body?: unknown; headers?: Record<string, string> }
export type ApiMocks = Record<string, Reply | ((body: unknown) => Reply)>

export const apiError = (status: number, code: string, message = "Error", details: unknown = null): Reply => ({
  status,
  body: { error: { code, message, details } },
})

/** Simula `fetch`: claves `"MÉTODO /ruta"` (sin `/api`). Lo no definido responde 401 en /auth/me y 404 en lo demás. */
export function mockApi(mocks: ApiMocks) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).replace(/^\/api/, "").split("?")[0]
    const key = `${init?.method ?? "GET"} ${path}`
    const entry = mocks[key]
    let reply: Reply
    if (entry) reply = typeof entry === "function" ? entry(init?.body ? JSON.parse(String(init.body)) : undefined) : entry
    else if (key === "GET /health") reply = { body: { status: "ok", database: "ok" } }
    else if (key === "GET /auth/me") reply = apiError(401, "UNAUTHENTICATED")
    else reply = apiError(404, "NOT_FOUND")
    const status = reply.status ?? 200
    return new Response(reply.body === undefined || status === 204 ? null : JSON.stringify(reply.body), { status, headers: reply.headers })
  })
  vi.stubGlobal("fetch", fn)
  return fn
}
