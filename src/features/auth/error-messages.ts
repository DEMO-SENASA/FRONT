import { ApiError } from "@/shared/api/client"

function minutesRemaining(details: unknown): number | null {
  if (typeof details === "object" && details !== null && "minutes_remaining" in details) {
    const n = Number((details as { minutes_remaining: unknown }).minutes_remaining)
    if (Number.isFinite(n) && n > 0) return Math.ceil(n)
  }
  return null
}

/** Mensaje en español para mostrar al usuario a partir del error de la API. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Ocurrió un error inesperado. Inténtalo nuevamente."
  switch (error.code) {
    case "INVALID_CREDENTIALS":
      return "Correo o contraseña incorrectos."
    case "ACCOUNT_NOT_ACTIVE":
      return "Tu cuenta aún no está activada. Revisa el enlace de activación enviado a tu correo institucional."
    case "ACCOUNT_LOCKED": {
      const minutes = minutesRemaining(error.details)
      return minutes
        ? `Tu cuenta está bloqueada temporalmente. Inténtalo de nuevo en ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`
        : "Tu cuenta está bloqueada temporalmente. Inténtalo de nuevo más tarde."
    }
    case "RATE_LIMITED":
      return "Demasiados intentos. Espera unos minutos e inténtalo de nuevo."
    case "EMAIL_DOMAIN_NOT_ALLOWED":
      return "Solo se permiten correos institucionales @senasa.gob.pe."
    case "WEAK_PASSWORD":
      return "La contraseña no cumple la política: mínimo 10 caracteres, con letras y números."
    case "ORG_UNIT_INVALID":
      return "La unidad orgánica seleccionada no es válida."
    case "TOKEN_INVALID":
      return "El enlace no es válido o ya venció."
    case "USE_INSTITUTIONAL_LOGIN":
      return "Los correos @senasa.gob.pe deben ingresar con su cuenta institucional."
    case "CODE_INVALID":
      return "El código es incorrecto o ya venció. Revisa tu correo o solicita uno nuevo."
    case "SESSION_EXPIRED":
      return "Tu sesión venció por inactividad. Vuelve a ingresar."
    case "GUEST_UNAUTHENTICATED":
      return "Tu verificación de correo venció. Verifica tu correo nuevamente."
    case "USER_NOT_FOUND":
      return "El usuario ya no existe."
    case "CANNOT_DISABLE_SELF":
      return "No puedes deshabilitar tu propia cuenta."
    case "USER_NOT_ACTIVATED":
      return "El usuario aún no activó su cuenta, por lo que no se puede habilitar o deshabilitar."
    case "LAST_ADMIN":
      return "Debe quedar al menos un administrador activo."
    case "CANNOT_REMOVE_OWN_ADMIN":
      return "No puedes quitarte a ti mismo el rol de administrador."
    case "USER_ALREADY_ACTIVE":
      return "El usuario ya activó su cuenta."
    default:
      return error.message
  }
}
