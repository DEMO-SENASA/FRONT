import type { SettingKind } from "./schemas"

export type SettingMeta = { label: string; kind: SettingKind; hint: string }

/** Parámetros conocidos, en el orden en que se muestran. */
export const SETTINGS_META: Record<string, SettingMeta> = {
  response_sla_minutes: { label: "Plazo de respuesta (minutos)", kind: "minutes", hint: "Tiempo que tiene el Área de Gestión para responder." },
  sla_business_hours_only: { label: "El plazo corre solo en horario de atención", kind: "bool", hint: "Si se desmarca, el plazo corre las 24 horas." },
  min_advance_minutes: { label: "Anticipación mínima (minutos)", kind: "minutes", hint: "Con cuánta anticipación se puede solicitar una reserva." },
  cancel_min_minutes: { label: "Cancelación hasta (minutos antes)", kind: "minutes", hint: "Minutos mínimos antes del inicio para poder cancelar." },
  extraordinary_cancel_email: { label: "Correo para cancelaciones extraordinarias", kind: "email", hint: "Se muestra al solicitante cuando ya no puede cancelar en el sistema." },
  personal_data_retention_hours: { label: "Retención de datos personales (horas)", kind: "hours", hint: "Los datos de externos se anonimizan tras este tiempo." },
  default_open_time: { label: "Hora de apertura general", kind: "time", hint: "Horario de los espacios que no definen el suyo." },
  default_close_time: { label: "Hora de cierre general", kind: "time", hint: "Debe ser posterior a la apertura." },
  lodging_checkin_time: { label: "Hora de ingreso al hospedaje", kind: "time", hint: "" },
  lodging_checkout_time: { label: "Hora de salida del hospedaje", kind: "time", hint: "" },
  allowed_email_domain: { label: "Dominio de correo institucional", kind: "domain", hint: "Solo este dominio puede registrarse como interno." },
}
