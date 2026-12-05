// TODO: estos tipos se generarán desde el esquema OpenAPI del backend; por ahora se escriben a mano.

export interface HealthResponse {
  status: "ok" | "degraded"
  database: "ok" | "error"
}

/** Formato de error del backend: {"error": {"code", "message", "details"}} */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}
