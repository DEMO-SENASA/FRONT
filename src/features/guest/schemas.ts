import { z } from "zod"
import { email } from "@/features/auth/schemas"

export const guestEmailSchema = z.object({ email })
export type GuestEmailForm = z.infer<typeof guestEmailSchema>

export const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Ingresa el código de 6 dígitos."),
})
export type CodeForm = z.infer<typeof codeSchema>
