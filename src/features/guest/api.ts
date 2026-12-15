import { apiFetch } from "@/shared/api/client"
import type { GuestSessionOut, MessageOut } from "@/shared/api/types"

export const requestEmailCode = (email: string) =>
  apiFetch<MessageOut>("/guest/email-code", { method: "POST", body: { email } })
export const verifyCode = (body: { email: string; code: string }) =>
  apiFetch<GuestSessionOut>("/guest/verify", { method: "POST", body })
export const fetchGuestMe = (opts?: { renew?: boolean }) => apiFetch<GuestSessionOut>("/guest/me", opts)
export const guestLogout = () => apiFetch<void>("/guest/logout", { method: "POST" })
