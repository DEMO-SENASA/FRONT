import { z } from "zod"

// ---- Bloqueos ----
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/

/** Fechas en formato de `datetime-local` (hora de Lima): `YYYY-MM-DDTHH:mm`. */
export const blockSchema = z
  .object({
    spaceId: z.string(),
    start: z.string().regex(DATETIME, "Indica la fecha y hora de inicio."),
    end: z.string().regex(DATETIME, "Indica la fecha y hora de fin."),
    reason: z.string().trim().min(3, "Indica el motivo (mínimo 3 caracteres).").max(300, "El motivo es demasiado largo."),
  })
  .superRefine((v, ctx) => {
    if (DATETIME.test(v.start) && DATETIME.test(v.end) && v.end <= v.start)
      ctx.addIssue({ code: "custom", path: ["end"], message: "El fin debe ser posterior al inicio." })
  })
export type BlockForm = z.infer<typeof blockSchema>

// ---- Parámetros ----
export type SettingKind = "minutes" | "hours" | "time" | "bool" | "domain" | "email"

const INTEGER = /^\d+$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const DOMAIN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/

/** Valor del campo (texto) según el tipo de parámetro; se convierte con `settingValue`. */
export const settingSchema = (kind: SettingKind) => {
  let value: z.ZodString
  switch (kind) {
    case "minutes":
    case "hours":
      value = z.string().trim().regex(INTEGER, "Indica un número entero mayor o igual a 0.")
      break
    case "time":
      value = z.string().regex(TIME, "Indica una hora válida (HH:MM).")
      break
    case "domain":
      value = z.string().trim().toLowerCase().regex(DOMAIN, "Indica un dominio válido (por ejemplo senasa.gob.pe).")
      break
    case "email":
      // Vacío permitido: sin correo, se indica al solicitante que escriba al Área de Gestión.
      value = z.string().trim().refine((v) => v === "" || z.email().safeParse(v).success, "Indica un correo válido.")
      break
    default:
      value = z.string()
  }
  return z.object({ value })
}

export const settingValue = (kind: SettingKind, text: string): string | number | boolean =>
  kind === "minutes" || kind === "hours" ? Number(text) : kind === "bool" ? text === "true" : text.trim().toLowerCase()

// ---- Espacios ----
const optionalInt = (label: string, min: number) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (INTEGER.test(v) && Number(v) >= min), `${label}: indica un número entero${min > 0 ? " mayor a 0" : ""}.`)

export const spaceSchema = (requireCapacity: boolean) =>
  z
    .object({
      name: z.string().trim().min(2, "Indica el nombre del espacio.").max(100, "El nombre es demasiado largo."),
      description: z.string().trim().max(500, "Máximo 500 caracteres."),
      location: z.string().trim().max(200, "Máximo 200 caracteres."),
      photoUrl: z
        .string()
        .trim()
        .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Indica una dirección web válida (https://…)."),
      capacity: optionalInt("Capacidad", 1),
      allowExternal: z.boolean(),
      active: z.boolean(),
      openTime: z.string().refine((v) => v === "" || TIME.test(v), "Hora no válida."),
      closeTime: z.string().refine((v) => v === "" || TIME.test(v), "Hora no válida."),
      minAdvance: optionalInt("Anticipación", 0),
      responseSla: optionalInt("Plazo de respuesta", 0),
      cancelMin: optionalInt("Cancelación", 0),
    })
    .superRefine((v, ctx) => {
      if (requireCapacity && v.capacity === "")
        ctx.addIssue({ code: "custom", path: ["capacity"], message: "Indica las plazas disponibles." })
      if (v.openTime && v.closeTime && v.closeTime <= v.openTime)
        ctx.addIssue({ code: "custom", path: ["closeTime"], message: "El cierre debe ser posterior a la apertura." })
    })
export type SpaceForm = z.infer<ReturnType<typeof spaceSchema>>

// ---- Unidades orgánicas ----
export const orgUnitSchema = z.object({
  code: z.string().trim().min(1, "Indica el código.").max(30, "Máximo 30 caracteres."),
  name: z.string().trim().min(2, "Indica el nombre.").max(150, "Máximo 150 caracteres."),
  active: z.boolean(),
})
export type OrgUnitForm = z.infer<typeof orgUnitSchema>
