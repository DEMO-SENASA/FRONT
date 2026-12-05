import type { RequestStatus } from "@/shared/api/types"

export const STATUSES: RequestStatus[] = ["PENDIENTE", "EN_REVISION", "OBSERVADA", "DERIVADA", "APROBADA", "RECHAZADA", "CANCELADA"]

/** Estados en trámite: tienen plazo de respuesta vigente. */
export const IN_PROGRESS: RequestStatus[] = ["PENDIENTE", "EN_REVISION", "DERIVADA"]

export const STATUS_INFO: Record<RequestStatus, { label: string; className: string; help: string }> = {
  PENDIENTE: {
    label: "Pendiente",
    className: "border-info/40 bg-info-soft text-info",
    help: "Recibimos tu solicitud. El Área de Gestión la revisará y te responderá por correo dentro del plazo indicado.",
  },
  EN_REVISION: {
    label: "En revisión",
    className: "border-info/40 bg-info-soft text-info",
    help: "Tu solicitud está siendo revisada por el Área de Gestión. Te avisaremos por correo cuando haya una respuesta.",
  },
  OBSERVADA: {
    label: "Observada",
    className: "border-warning/40 bg-warning-soft text-warning",
    help: "Debes corregir tu solicitud según la observación indicada y reenviarla para que continúe su revisión.",
  },
  DERIVADA: {
    label: "Derivada a DELYC",
    className: "border-info/40 bg-info-soft text-info",
    help: "El Área de Gestión derivó tu solicitud a DELYC para su aprobación. Te responderemos por correo.",
  },
  APROBADA: {
    label: "Aprobada",
    className: "border-success/40 bg-success-soft text-success",
    help: "Tu solicitud fue aprobada. Revisa abajo el espacio asignado. Puedes cancelarla hasta 3 horas antes del inicio.",
  },
  RECHAZADA: {
    label: "Rechazada",
    className: "border-danger/40 bg-danger-soft text-danger",
    help: "Tu solicitud no pudo ser atendida. Puedes registrar una nueva solicitud con otra fecha u otro espacio.",
  },
  CANCELADA: {
    label: "Cancelada",
    className: "border-border bg-muted text-muted-foreground",
    help: "Esta solicitud fue cancelada y ya no ocupa el espacio.",
  },
}
