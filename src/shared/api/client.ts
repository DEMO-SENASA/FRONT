import { getSession, markExpired, updateFromHeaders } from "./session"
import type { ApiErrorBody } from "./types"

export const API_BASE = "/api"

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.details = details
  }
}

/** `renew: false` consulta sin renovar la sesión (cabecera `X-Session-Renew: 0`). */
type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown; renew?: boolean }

// Consultas de estado, ingreso y salida: un 401 aquí es normal y no implica sesión vencida.
const AUTH_PROBES = /^\/(auth\/(me|login|logout)|guest\/)/

function noteAuthFailure(path: string, status: number, code: string) {
  if (status !== 401) return
  if (code === "SESSION_EXPIRED") {
    markExpired(getSession().kind ?? (path.startsWith("/guest") ? "guest" : "user"))
    return
  }
  const kind = code === "GUEST_UNAUTHENTICATED" ? "guest" : code === "UNAUTHENTICATED" ? "user" : null
  // Solo si había una sesión de ese tipo: así no se redirige a quien nunca ingresó.
  if (kind && !AUTH_PROBES.test(path) && getSession().kind === kind) markExpired(kind)
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) return false
  const err = (value as { error: unknown }).error
  return (
    typeof err === "object" &&
    err !== null &&
    typeof (err as { code?: unknown }).code === "string" &&
    typeof (err as { message?: unknown }).message === "string"
  )
}

/** Llama a la API (base `/api`) con cookies y JSON. Lanza `ApiError` si la respuesta no es ok. */
export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, headers, renew, ...rest } = options
  const finalHeaders = new Headers(headers)
  finalHeaders.set("Accept", "application/json")
  if (renew === false) finalHeaders.set("X-Session-Renew", "0")
  // Con FormData el navegador fija el Content-Type (con el boundary); no se debe forzar.
  const multipart = typeof FormData !== "undefined" && body instanceof FormData
  if (body !== undefined && !multipart) finalHeaders.set("Content-Type", "application/json")

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: finalHeaders,
      credentials: "include",
      body: body === undefined ? undefined : multipart ? (body as FormData) : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.")
  }

  updateFromHeaders(response.headers)

  let data: unknown = undefined
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = undefined
    }
  }

  if (!response.ok) {
    if (isErrorBody(data)) {
      const { code, message, details } = data.error
      noteAuthFailure(path, response.status, code)
      throw new ApiError(response.status, code, message, details)
    }
    throw new ApiError(response.status, "UNKNOWN", "Ocurrió un error inesperado. Inténtalo nuevamente.")
  }

  return data as T
}
