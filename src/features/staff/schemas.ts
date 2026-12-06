import { z } from "zod"

export const MIN_REASON = 3
export const MAX_TEXT = 500

/** Texto de un diálogo: motivo (obligatorio, 3 a 500 caracteres) o nota (opcional). */
export const textSchema = (required: boolean) =>
  z.object({
    text: required
      ? z.string().trim().min(MIN_REASON, `Escribe un motivo de al menos ${MIN_REASON} caracteres.`).max(MAX_TEXT, `Máximo ${MAX_TEXT} caracteres.`)
      : z.string().trim().max(MAX_TEXT, `Máximo ${MAX_TEXT} caracteres.`),
  })
export type TextForm = z.infer<ReturnType<typeof textSchema>>

const roomsSchema = (count: number) =>
  z.array(z.string()).length(count, count === 1 ? "Elige 1 habitación." : `Elige exactamente ${count} habitaciones.`)

/** Aprobación: en hospedaje exige tantas habitaciones como se pidieron; en otros servicios no hay habitaciones. */
export const approveSchema = (roomCount: number | null) =>
  z.object({
    note: z.string().trim().max(MAX_TEXT, `Máximo ${MAX_TEXT} caracteres.`),
    roomIds: roomCount == null ? z.array(z.string()) : roomsSchema(roomCount),
  })
export type ApproveForm = z.infer<ReturnType<typeof approveSchema>>

/** Reprogramación: fechas y horario nuevos (o estadía nueva), habitaciones en hospedaje y motivo. */
export const rescheduleSchema = (lodging: boolean, roomCount: number) =>
  z
    .object({
      date: z.string(),
      startTime: z.string(),
      endTime: z.string(),
      checkIn: z.string(),
      checkOut: z.string(),
      roomIds: lodging ? roomsSchema(roomCount) : z.array(z.string()),
      reason: textSchema(true).shape.text,
    })
    .superRefine((v, ctx) => {
      const need = (path: keyof typeof v, ok: boolean, message: string) => ok || ctx.addIssue({ code: "custom", path: [path], message })
      if (lodging) {
        need("checkIn", !!v.checkIn, "Indica la fecha de ingreso.")
        need("checkOut", !!v.checkOut, "Indica la fecha de salida.")
        need("checkOut", !v.checkIn || !v.checkOut || v.checkOut > v.checkIn, "La salida debe ser posterior al ingreso.")
      } else {
        need("date", !!v.date, "Indica la fecha.")
        need("startTime", !!v.startTime, "Indica la hora de inicio.")
        need("endTime", !!v.endTime, "Indica la hora de fin.")
        need("endTime", !v.startTime || !v.endTime || v.endTime > v.startTime, "La hora de fin debe ser posterior al inicio.")
      }
    })
export type RescheduleForm = z.infer<ReturnType<typeof rescheduleSchema>>
