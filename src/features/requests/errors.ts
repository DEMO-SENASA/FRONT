import { errorMessage } from "@/features/auth/error-messages"
import { ApiError } from "@/shared/api/client"
import { advanceText } from "./schedule"

export type WizardStepId = "service" | "schedule" | "activity" | "requester" | "review"

const STEP_BY_CODE: Record<string, WizardStepId> = {
  SLOT_UNAVAILABLE: "schedule",
  SLOT_BLOCKED: "schedule",
  ADVANCE_TOO_SHORT: "schedule",
  SPACE_INVALID: "schedule",
  CAPACITY_EXCEEDED: "activity",
  ACTIVITY_TYPE_INVALID: "activity",
  REQUESTER_REQUIRED: "requester",
  PRIVACY_CONSENT_REQUIRED: "requester",
  EXTERNAL_NOT_ALLOWED: "service",
}

/** Paso del asistente al que corresponde un error del servidor (o `review` si es general). */
export const stepForError = (error: unknown): WizardStepId =>
  (error instanceof ApiError && STEP_BY_CODE[error.code]) || "review"

/** Mensaje en español de un error al crear la solicitud. */
export function requestErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return errorMessage(error)
  switch (error.code) {
    case "SLOT_UNAVAILABLE":
      return "Ese horario ya no está disponible. Elige otro."
    case "SLOT_BLOCKED":
      return "El espacio está bloqueado en ese horario. Elige otro."
    case "ADVANCE_TOO_SHORT": {
      const minutes = (error.details as { min_advance_minutes?: number } | null)?.min_advance_minutes
      return minutes
        ? `Las reservas se solicitan con al menos ${advanceText(minutes)} de anticipación.`
        : "Las reservas se solicitan con más anticipación. Elige una fecha posterior."
    }
    case "SPACE_INVALID":
      return "El espacio elegido ya no está disponible. Vuelve a elegirlo."
    case "CAPACITY_EXCEEDED":
      return "La cantidad indicada supera la capacidad del espacio."
    case "ACTIVITY_TYPE_INVALID":
      return "El tipo de actividad no es válido para este servicio. Elige otro."
    case "REQUESTER_REQUIRED":
      return "Completa tus datos de contacto para continuar."
    case "EXTERNAL_NOT_ALLOWED":
      return "Este espacio no está disponible para solicitantes externos."
    case "GUEST_UNAUTHENTICATED":
      return "Tu verificación de correo venció. Verifica tu correo nuevamente."
    case "FORBIDDEN":
      return "No tienes permiso para realizar esta acción."
    default:
      return errorMessage(error)
  }
}
