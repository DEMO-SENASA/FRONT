import { z } from "zod"
import type { KitchenChoice } from "@/features/catalog/services"
import type { AvailabilityOut, Service, SpaceOut } from "@/shared/api/types"
import {
  addDays,
  limaDateOf,
  limaInstant,
  limaTimeOf,
  minStartFor,
  minutesToTime,
  formatLimaDate,
  timeToMinutes,
} from "@/shared/lib/lima-time"
import { CHECK_IN_TIME, MAX_NIGHTS } from "./schemas"

export type ScheduleValues = {
  date: string
  startTime: string
  endTime: string
  checkIn: string
  checkOut: string
  /** Plazas (estacionamiento) o habitaciones (hospedaje), como texto del campo. */
  units: string
  /** Solo cocina/comedor: qué espacios se piden. */
  kitchen: KitchenChoice
}

export const emptySchedule: ScheduleValues = { date: "", startTime: "", endTime: "", checkIn: "", checkOut: "", units: "1", kitchen: "COCINA" }

export type ScheduleContext = {
  service: Service
  space: SpaceOut | undefined
  availability: AvailabilityOut | undefined
  loading: boolean
  now: Date
}

export function advanceText(minutes: number): string {
  if (minutes % 60 === 0) {
    const h = minutes / 60
    return `${h} ${h === 1 ? "hora" : "horas"}`
  }
  return `${minutes} minutos`
}
const advanceMessage = (minutes: number) => `Las reservas se solicitan con al menos ${advanceText(minutes)} de anticipación.`

/** Primer día de calendario (Lima) elegible para una reserva por horas. */
export const firstBookableDate = (minAdvance: number, now: Date) => limaDateOf(minStartFor(minAdvance, now))

/** Primer día de ingreso elegible en hospedaje (ingreso a las 14:00). */
export function firstCheckInDate(minAdvance: number, now: Date): string {
  const start = minStartFor(minAdvance, now)
  return limaTimeOf(start) <= CHECK_IN_TIME ? limaDateOf(start) : addDays(limaDateOf(start), 1)
}

// ---- Franjas de 30 min ----

export type SlotStatus = "free" | "reserved" | "blocked" | "past" | "full"
export type Slot = { time: string; status: SlotStatus; free: number | null }

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd

/** Estado de cada franja de 30 min del día entre apertura y cierre. */
export function buildSlots(
  date: string,
  space: Pick<SpaceOut, "open_time" | "close_time" | "capacity" | "capacity_mode">,
  availability: AvailabilityOut | undefined,
  minStart: Date,
  units: number,
): Slot[] {
  const slots: Slot[] = []
  const pool = space.capacity_mode === "POOL"
  for (let m = timeToMinutes(space.open_time); m < timeToMinutes(space.close_time); m += 30) {
    const time = minutesToTime(m)
    const s = limaInstant(date, time).getTime()
    const e = s + 30 * 60_000
    let status: SlotStatus = "free"
    let free: number | null = null
    if (s < minStart.getTime()) status = "past"
    else if (availability) {
      const hits = availability.intervals.filter((i) => overlaps(s, e, Date.parse(i.start_at), Date.parse(i.end_at)))
      if (hits.some((i) => i.kind === "BLOCKED")) status = "blocked"
      else if (!pool && hits.length) status = "reserved"
      else if (pool) {
        const used = Math.max(0, ...availability.segments.filter((g) => overlaps(s, e, Date.parse(g.start_at), Date.parse(g.end_at))).map((g) => g.used))
        free = (space.capacity ?? 0) - used
        if (free < units) status = "full"
      }
    }
    slots.push({ time, status, free })
  }
  return slots
}

/** "30 min", "2 h", "1 h 30 min". */
export function durationText(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ")
}

/** Momento del día de una franja, para agruparlas en la grilla. */
export function dayPart(time: string): "Mañana" | "Tarde" | "Noche" {
  const hour = timeToMinutes(time) / 60
  return hour < 12 ? "Mañana" : hour < 18 ? "Tarde" : "Noche"
}

/** Todas las franjas entre `start` (incluida) y `end` (excluida) están libres. */
export function rangeIsFree(slots: Slot[], start: string, end: string): boolean {
  const range = slots.filter((s) => s.time >= start && s.time < end)
  return range.length === (timeToMinutes(end) - timeToMinutes(start)) / 30 && range.every((s) => s.status === "free")
}

// ---- Validación del paso ----

export type ScheduleErrors = Partial<Record<keyof ScheduleValues, string>>

export function validateSchedule(values: ScheduleValues, ctx: ScheduleContext): ScheduleErrors {
  const { space, availability, now } = ctx
  const minAdvance = space?.min_advance_minutes ?? 0
  const errors: ScheduleErrors = {}
  const schema = z.object({}).superRefine((_, zctx) => {
    const add = (path: keyof ScheduleValues, message: string) => zctx.addIssue({ code: "custom", path: [path], message })
    const units = Number(values.units)
    const minStart = minStartFor(minAdvance, now)
    if (!space) return add(ctx.service === "HOSPEDAJE" ? "checkIn" : "date", "No se pudo cargar la información del espacio. Inténtalo de nuevo.")

    if (ctx.service === "HOSPEDAJE") {
      if (!values.checkIn) add("checkIn", "Elige la fecha de ingreso.")
      if (!values.checkOut) add("checkOut", "Elige la fecha de salida.")
      if (!values.checkIn || !values.checkOut) return
      if (values.checkOut <= values.checkIn) return add("checkOut", "La salida debe ser posterior al ingreso.")
      if (limaInstant(values.checkIn, CHECK_IN_TIME) < minStart) return add("checkIn", advanceMessage(minAdvance))
      const nights = Math.round((Date.parse(values.checkOut) - Date.parse(values.checkIn)) / 86_400_000)
      if (nights > MAX_NIGHTS) return add("checkOut", `La estadía no puede superar ${MAX_NIGHTS} noches.`)
      if (!Number.isInteger(units) || units < 1) return add("units", "Ingresa el número de habitaciones (mínimo 1).")
      if (ctx.loading) return add("units", "Espera a que cargue la disponibilidad.")
      const short = availability?.nights.find((n) => n.free_rooms < units)
      if (short) add("units", `Solo hay ${short.free_rooms} habitaciones libres la noche del ${formatLimaDate(short.date)}.`)
      return
    }

    if (!values.date) add("date", "Elige la fecha.")
    // Si ni siquiera el cierre del día cumple la anticipación, todo el día queda descartado.
    if (values.date && limaInstant(values.date, space.close_time) <= minStart) return add("date", advanceMessage(minAdvance))
    if (!values.startTime) add("startTime", "Elige la hora de inicio.")
    if (!values.endTime) add("endTime", "Elige la hora de fin.")
    if (!values.date || !values.startTime || !values.endTime) return
    if (timeToMinutes(values.endTime) <= timeToMinutes(values.startTime)) return add("endTime", "La hora de fin debe ser posterior a la de inicio.")
    if (values.startTime < space.open_time || values.endTime > space.close_time) {
      return add("startTime", `El horario de atención es de ${space.open_time} a ${space.close_time}.`)
    }
    if (limaInstant(values.date, values.startTime) < minStart) return add("date", advanceMessage(minAdvance))
    if (ctx.service === "ESTACIONAMIENTO") {
      const cap = space.capacity ?? 0
      if (!Number.isInteger(units) || units < 1 || (cap && units > cap)) return add("units", `Ingresa una cantidad de plazas entre 1 y ${cap}.`)
    }
    if (ctx.loading) return add("endTime", "Espera a que cargue la disponibilidad.")
    const slots = buildSlots(values.date, space, availability, minStart, ctx.service === "ESTACIONAMIENTO" ? units : 1)
    if (!rangeIsFree(slots, values.startTime, values.endTime)) {
      add("endTime", ctx.service === "ESTACIONAMIENTO" ? "No hay suficientes plazas libres en todo el horario elegido." : "El horario elegido cruza franjas ocupadas o bloqueadas.")
    }
  })
  const result = schema.safeParse({})
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof ScheduleValues
      errors[key] ??= issue.message
    }
  }
  return errors
}

// ---- Varios espacios en un mismo horario (cocina y comedor) ----

/** Un espacio "virtual" que cumple las reglas de todos: apertura más tardía, cierre más temprano, mayor anticipación. */
export function mergeSpaces(spaces: SpaceOut[]): SpaceOut | undefined {
  const [first, ...rest] = spaces
  if (!first) return undefined
  return rest.reduce<SpaceOut>(
    (m, s) => ({
      ...m,
      open_time: s.open_time > m.open_time ? s.open_time : m.open_time,
      close_time: s.close_time < m.close_time ? s.close_time : m.close_time,
      min_advance_minutes: Math.max(m.min_advance_minutes, s.min_advance_minutes),
    }),
    first,
  )
}

/** Une la ocupación de varios espacios: una franja está libre solo si lo está en todos. */
export function mergeAvailability(list: (AvailabilityOut | undefined)[]): AvailabilityOut | undefined {
  const [first, ...rest] = list.filter((a): a is AvailabilityOut => !!a)
  return first && rest.reduce<AvailabilityOut>((m, a) => ({ ...m, intervals: [...m.intervals, ...a.intervals], segments: [...m.segments, ...a.segments] }), first)
}
