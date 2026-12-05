import type { components } from "./schema"

// Los tipos de la API se generan con `npm run gen:api` (ver README); aquí se exponen alias legibles.
type Schemas = components["schemas"]

export type MeOut = Schemas["MeOut"]
export type OrgUnitOut = Schemas["OrgUnitOut"]
export type MessageOut = Schemas["MessageOut"]
export type LoginIn = Schemas["LoginIn"]
export type RegisterIn = Schemas["RegisterIn"]
export type ActivateIn = Schemas["ActivateIn"]
export type ForgotPasswordIn = Schemas["ForgotPasswordIn"]
export type ResetPasswordIn = Schemas["ResetPasswordIn"]

export type GuestSessionOut = Schemas["GuestSessionOut"]
export type EmailCodeIn = Schemas["EmailCodeIn"]
export type VerifyIn = Schemas["VerifyIn"]
export type UserAdminOut = Schemas["UserAdminOut"]
export type UserPageOut = Schemas["UserPageOut"]
export type UserAdminUpdateIn = Schemas["UserAdminUpdateIn"]
export type UserRolesIn = Schemas["UserRolesIn"]
export type UserStatus = UserAdminOut["status"]

export type Role = "SOLICITANTE" | "REVISOR" | "APROBADOR" | "ADMIN"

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
