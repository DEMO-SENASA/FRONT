import type { StaffAction } from "./api"

export type SimpleAction = Extract<StaffAction, "start-review" | "observe" | "forward" | "reject" | "cancel">

type SimpleConfig = {
  title: string
  description: string
  submit: string
  pending: string
  success: string
  /** `none`: solo confirmación; `reason`: motivo obligatorio; `note`: nota opcional. */
  field: "none" | "reason" | "note"
  label?: string
  destructive?: boolean
}

export const SIMPLE_ACTIONS: Record<SimpleAction, SimpleConfig> = {
  "start-review": {
    title: "Tomar en revisión",
    description: "La solicitud pasará a «En revisión» y quedará a tu cargo.",
    submit: "Tomar en revisión",
    pending: "Procesando…",
    success: "La solicitud está en revisión.",
    field: "none",
  },
  observe: {
    title: "Observar solicitud",
    description: "El solicitante recibirá tu observación por correo para corregir y reenviar.",
    submit: "Observar",
    pending: "Enviando…",
    success: "Solicitud observada. Se avisó al solicitante.",
    field: "reason",
    label: "Observación para el solicitante",
  },
  forward: {
    title: "Derivar a DELYC",
    description: "La solicitud pasará a DELYC para su aprobación.",
    submit: "Derivar",
    pending: "Derivando…",
    success: "Solicitud derivada a DELYC.",
    field: "note",
    label: "Nota para DELYC",
  },
  reject: {
    title: "Rechazar solicitud",
    description: "El solicitante recibirá el motivo por correo. Esta acción no se puede deshacer.",
    submit: "Rechazar",
    pending: "Rechazando…",
    success: "Solicitud rechazada. Se avisó al solicitante.",
    field: "reason",
    label: "Motivo del rechazo",
    destructive: true,
  },
  cancel: {
    title: "Cancelar solicitud",
    description: "Se liberará el espacio y el solicitante recibirá el motivo por correo. Esta acción no se puede deshacer.",
    submit: "Cancelar solicitud",
    pending: "Cancelando…",
    success: "Solicitud cancelada. El espacio quedó libre.",
    field: "reason",
    label: "Motivo de la cancelación",
    destructive: true,
  },
}
