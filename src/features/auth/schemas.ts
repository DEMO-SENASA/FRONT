import { z } from "zod"

export const INSTITUTIONAL_DOMAIN = "@senasa.gob.pe"
export const PASSWORD_POLICY = "Mínimo 10 caracteres, con letras y números."

/** El BACK rechaza (422) correos con parte local no ASCII; se replica la regla aquí. */
export const ASCII_LOCAL_MESSAGE = "Usa un correo sin tildes ni caracteres especiales antes de la @."
const hasAsciiLocalPart = (v: string) => /^[ -~]*$/.test(v.slice(0, Math.max(v.lastIndexOf("@"), 0)))

export const email = z
  .string()
  .trim()
  .min(1, "Ingresa tu correo.")
  .refine(hasAsciiLocalPart, ASCII_LOCAL_MESSAGE)
  .email("Ingresa un correo válido.")

const institutionalEmail = email.refine((v) => v.toLowerCase().endsWith(INSTITUTIONAL_DOMAIN), {
  message: `Usa tu correo institucional (${INSTITUTIONAL_DOMAIN}).`,
})

export const passwordSchema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres.")
  .regex(/[A-Za-z]/, "La contraseña debe incluir al menos una letra.")
  .regex(/\d/, "La contraseña debe incluir al menos un número.")

const confirm = (v: { password: string; confirmPassword: string }, ctx: z.RefinementCtx) => {
  if (v.password !== v.confirmPassword) {
    ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Las contraseñas no coinciden." })
  }
}

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Ingresa tu contraseña."),
})
export type LoginForm = z.infer<typeof loginSchema>

export const registerSchema = z.object({
    full_name: z.string().trim().min(3, "Ingresa tu nombre completo (mínimo 3 caracteres).").max(200, "Máximo 200 caracteres."),
    email: institutionalEmail,
    org_unit_id: z.string().min(1, "Selecciona tu unidad orgánica."),
    position: z.string().trim().max(120, "Máximo 120 caracteres."),
    phone: z.string().trim().max(30, "Máximo 30 caracteres."),
})
export type RegisterForm = z.infer<typeof registerSchema>

export const forgotSchema = z.object({ email })
export type ForgotForm = z.infer<typeof forgotSchema>

/** Contraseña nueva con confirmación (restablecer y activar). */
export const newPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string().min(1, "Confirma tu contraseña.") })
  .superRefine(confirm)
export type NewPasswordForm = z.infer<typeof newPasswordSchema>
