import { apiFetch } from "@/shared/api/client"
import type {
  ActivateIn,
  ForgotPasswordIn,
  LoginIn,
  MeOut,
  MessageOut,
  OrgUnitOut,
  RegisterIn,
  ResetPasswordIn,
} from "@/shared/api/types"

export const login = (body: LoginIn) => apiFetch<MeOut>("/auth/login", { method: "POST", body })
export const logout = () => apiFetch<void>("/auth/logout", { method: "POST" })
export const fetchMe = (opts?: { renew?: boolean }) => apiFetch<MeOut>("/auth/me", opts)
export const register = (body: RegisterIn) => apiFetch<MessageOut>("/auth/register", { method: "POST", body })
export const activate = (body: ActivateIn) => apiFetch<void>("/auth/activate", { method: "POST", body })
export const forgotPassword = (body: ForgotPasswordIn) =>
  apiFetch<MessageOut>("/auth/password/forgot", { method: "POST", body })
export const resetPassword = (body: ResetPasswordIn) =>
  apiFetch<void>("/auth/password/reset", { method: "POST", body })
export const fetchOrgUnits = () => apiFetch<OrgUnitOut[]>("/org-units")
