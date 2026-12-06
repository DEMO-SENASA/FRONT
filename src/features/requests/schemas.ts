import { z } from "zod"
import type { DocType, Service } from "@/shared/api/types"

export const DOC_TYPES: DocType[] = ["DNI", "CE", "RUC", "PASAPORTE"]
export const GUEST_DOC_TYPES: DocType[] = ["DNI", "CE", "PASAPORTE"]
export const HOURLY_SERVICES: Service[] = ["AUDITORIO", "COCINA", "COMEDOR", "ESTACIONAMIENTO"]
export const WITH_ATTENDEES: Service[] = ["AUDITORIO", "COCINA", "COMEDOR"]
/** Capacidad de respaldo del estacionamiento si el catálogo no la entrega (p. ej. invitados). Único lugar. */
export const PARKING_CAPACITY = 20
export const MAX_PLATE_DESCRIPTION = 100
export const MAX_NIGHTS = 60
export const CHECK_IN_TIME = "14:00"
export const CHECK_OUT_TIME = "12:00"

export const isHospedaje = (service: Service | null) => service === "HOSPEDAJE"

/** Mensaje de error del número de documento según su tipo, o `null` si es válido. */
export function docNumberIssue(type: DocType, value: string): string | null {
  const v = value.trim()
  if (!v) return "Ingresa el número de documento."
  if (type === "DNI") return /^\d{8}$/.test(v) ? null : "El DNI debe tener 8 dígitos."
  if (type === "RUC") return /^\d{11}$/.test(v) ? null : "El RUC debe tener 11 dígitos."
  return /^[A-Za-z0-9-]{6,20}$/.test(v) ? null : "Ingresa un documento válido (6 a 20 letras o números)."
}

const docRefine = (v: { doc_type: DocType; doc_number: string }, ctx: z.RefinementCtx) => {
  const issue = docNumberIssue(v.doc_type, v.doc_number)
  if (issue) ctx.addIssue({ code: "custom", path: ["doc_number"], message: issue })
}

// ---- Vehículos (estacionamiento) ----

/** Placa en mayúsculas y sin espacios, como la normaliza el BACK. */
export const normalizePlate = (value: string) => value.replace(/\s+/g, "").toUpperCase()
export const PLATE_PATTERN = /^[A-Z0-9-]{5,10}$/

export const vehicleSchema = z.object({
  plate: z
    .string()
    .transform(normalizePlate)
    .pipe(z.string().regex(PLATE_PATTERN, "Ingresa una placa válida (5 a 10 letras, números o guion).")),
  description: z.string().trim().max(MAX_PLATE_DESCRIPTION, `Máximo ${MAX_PLATE_DESCRIPTION} caracteres.`),
})
export type VehicleValues = { plate: string; description: string }
export const emptyVehicle: VehicleValues = { plate: "", description: "" }

/** Estacionamiento: como adicional del auditorio (`enabled`, `count`) o solo (las plazas vienen del horario). */
export type ParkingValues = { enabled: boolean; count: string; vehicles: VehicleValues[] }
export const parkingNotice = (capacity: number) =>
  `El estacionamiento tiene capacidad para ${capacity} vehículos en total y se comparte con otras actividades. La disponibilidad se confirma al aprobar.`

export const emptyParking: ParkingValues = { enabled: false, count: "1", vehicles: [] }

// ---- Actividad (paso 3) ----

const guestSchema = z
  .object({
    full_name: z.string().trim().min(3, "Ingresa el nombre completo.").max(200),
    doc_type: z.enum(["DNI", "CE", "PASAPORTE", "RUC"]),
    doc_number: z.string(),
    organization: z.string().trim().max(200, "Máximo 200 caracteres."),
  })
  .superRefine(docRefine)

const activityBase = z.object({
  activity_name: z.string().trim().min(1, "Este campo es obligatorio.").max(200, "Máximo 200 caracteres."),
  purpose: z.string().trim().min(1, "Este campo es obligatorio.").max(2000, "Máximo 2000 caracteres."),
  activity_type: z.string().min(1, "Selecciona un tipo de actividad."),
  attendees: z.string(),
  responsible_name: z.string().trim().max(200, "Máximo 200 caracteres."),
  external_participation: z.boolean(),
  notes: z.string().trim().max(2000, "Máximo 2000 caracteres."),
  guests: z.array(guestSchema),
  parking: z.object({
    enabled: z.boolean(),
    count: z.string(),
    vehicles: z.array(z.object({ plate: z.string(), description: z.string() })),
  }),
})
export type ActivityValues = z.infer<typeof activityBase>

export const emptyActivity: ActivityValues = {
  activity_name: "",
  purpose: "",
  activity_type: "",
  attendees: "",
  responsible_name: "",
  external_participation: false,
  notes: "",
  guests: [],
  parking: emptyParking,
}

export const emptyGuest: ActivityValues["guests"][number] = { full_name: "", doc_type: "DNI", doc_number: "", organization: "" }

export type ActivityOptions = {
  /** Plazas del estacionamiento en total (adicional del auditorio). */
  parkingCapacity?: number
  /** Plazas pedidas en una solicitud de estacionamiento solo (tope de vehículos). */
  parkingUnits?: number
  /** Complemento del mensaje de capacidad cuando hay varios espacios, p. ej. "Comedor". */
  capacityLabel?: string
}

/** Reglas del paso Actividad según el servicio (mismas que el BACK). `rooms` = habitaciones pedidas (hospedaje). */
export function activitySchema(service: Service, capacity: number | null, rooms: number, options: ActivityOptions = {}) {
  const { parkingCapacity = PARKING_CAPACITY, parkingUnits = 0, capacityLabel } = options
  return activityBase.superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    const addAt = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message })
    if (WITH_ATTENDEES.includes(service)) {
      const n = Number(v.attendees)
      if (!v.attendees.trim() || !Number.isInteger(n) || n < 1) add("attendees", "Ingresa el número de asistentes (mínimo 1).")
      else if (capacity && n > capacity) add("attendees", `La capacidad máxima es de ${capacity} personas${capacityLabel ? ` (${capacityLabel})` : ""}.`)
    }
    if (service !== "ESTACIONAMIENTO" && !v.responsible_name.trim()) {
      add("responsible_name", service === "HOSPEDAJE" ? "Ingresa el servidor responsable." : "Ingresa el nombre del responsable.")
    }
    const withVehicles = (max: number) => {
      v.parking.vehicles.forEach((vehicle, i) => {
        const parsed = vehicleSchema.safeParse(vehicle)
        if (!parsed.success) for (const issue of parsed.error.issues) addAt(["parking", "vehicles", i, String(issue.path[0])], issue.message)
      })
      if (v.parking.vehicles.length > max) addAt(["parking", "vehicles"], `No puedes registrar más vehículos (${v.parking.vehicles.length}) que plazas (${max}).`)
    }
    if (service === "AUDITORIO" && v.parking.enabled) {
      const n = Number(v.parking.count)
      if (!Number.isInteger(n) || n < 1 || n > parkingCapacity) addAt(["parking", "count"], `Ingresa una cantidad de plazas entre 1 y ${parkingCapacity}.`)
      else withVehicles(n)
    }
    if (service === "ESTACIONAMIENTO") withVehicles(parkingUnits)
    if (service === "HOSPEDAJE") {
      if (v.guests.length < 1) add("guests", "Agrega al menos un huésped.")
      else if (rooms > v.guests.length) add("guests", `Pediste ${rooms} habitaciones: registra al menos ${rooms} huéspedes (no puede haber más habitaciones que huéspedes).`)
    }
  })
}

// ---- Solicitante (paso 4, invitado) ----

const requesterBase = z.object({
  full_name: z.string().trim().min(3, "Ingresa tu nombre completo.").max(200),
  phone: z
    .string()
    .trim()
    .min(6, "Ingresa un teléfono de contacto válido.")
    .max(30)
    .regex(/^[0-9+()\s-]+$/, "Usa solo números, espacios y +()-."),
  doc_type: z.enum(["DNI", "CE", "RUC", "PASAPORTE"]),
  doc_number: z.string(),
  organization_name: z.string().trim().min(2, "Ingresa tu entidad u organización.").max(200),
  org_unit_id: z.string(),
  consent: z.boolean(),
})
export type RequesterValues = z.infer<typeof requesterBase>

export const requesterSchema = requesterBase.superRefine((v, ctx) => {
  docRefine(v, ctx)
  if (!v.consent) ctx.addIssue({ code: "custom", path: ["consent"], message: "Debes autorizar el tratamiento de tus datos personales." })
})

export const emptyRequester: RequesterValues = {
  full_name: "",
  phone: "",
  doc_type: "DNI",
  doc_number: "",
  organization_name: "",
  org_unit_id: "",
  consent: false,
}

export const CONSENT_TEXT =
  "Autorizo el tratamiento de mis datos personales para gestionar esta solicitud. Se eliminarán 48 horas después de finalizada."
