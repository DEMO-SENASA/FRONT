import type { CalendarOut } from "@/shared/api/types"
import { addDays, limaDateOf, limaTimeOf, toLimaISO } from "@/shared/lib/lima-time"

export type CalendarView = "week" | "month"
export type CalEventKind = "assignment" | "pending" | "block"

/** Entrada del calendario ya normalizada: una asignación, una solicitud pendiente o un bloqueo. */
export type CalEvent = {
  key: string
  kind: CalEventKind
  requestId: string | null
  code: string | null
  title: string
  /** Ids de los espacios que ocupa; vacío = todos (bloqueo general). */
  spaceIds: string[]
  spaceLabel: string
  start: Date
  end: Date
  /** Días de Lima (YYYY-MM-DD) que toca. */
  days: string[]
}

/** Días de Lima que cubre un intervalo (el fin exacto a medianoche no cuenta como día). */
export function eventDays(start: Date, end: Date): string[] {
  const first = limaDateOf(start)
  const last = limaDateOf(new Date(Math.max(end.getTime() - 1, start.getTime())))
  const days: string[] = []
  for (let d = first; d <= last && days.length < 62; d = addDays(d, 1)) days.push(d)
  return days
}

export function toEvents(data: CalendarOut | undefined, showPending: boolean): CalEvent[] {
  if (!data) return []
  const events: CalEvent[] = []
  const push = (e: Omit<CalEvent, "days" | "start" | "end"> & { start_at: string; end_at: string }) => {
    const { start_at, end_at, ...rest } = e
    const start = new Date(start_at)
    const end = new Date(end_at)
    events.push({ ...rest, start, end, days: eventDays(start, end) })
  }
  for (const a of data.assignments) {
    push({
      key: `a-${a.request_id}-${a.space.id}-${a.start_at}`,
      kind: "assignment",
      requestId: a.request_id,
      code: a.code,
      title: a.activity_name,
      spaceIds: [a.space.id],
      spaceLabel: a.space.code,
      start_at: a.start_at,
      end_at: a.end_at,
    })
  }
  if (showPending) {
    for (const p of data.pending) {
      const spaces = p.items.length ? p.items.map((i) => i.space) : p.space ? [p.space] : []
      push({
        key: `p-${p.request_id}`,
        kind: "pending",
        requestId: p.request_id,
        code: p.code,
        title: p.activity_name,
        spaceIds: spaces.map((s) => s.id),
        spaceLabel: spaces.map((s) => s.code).join(", "),
        start_at: p.start_at,
        end_at: p.end_at,
      })
    }
  }
  for (const b of data.blocks) {
    push({
      key: `b-${b.id}`,
      kind: "block",
      requestId: null,
      code: null,
      title: b.reason,
      spaceIds: b.space ? [b.space.id] : [],
      spaceLabel: b.space?.code ?? "Todos",
      start_at: b.start_at,
      end_at: b.end_at,
    })
  }
  return events.sort((a, b) => a.start.getTime() - b.start.getTime())
}

const dayOfWeek = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

/** Lunes de la semana de la fecha. */
export const weekStart = (date: string): string => addDays(date, -((dayOfWeek(date) + 6) % 7))

export type CalendarRange = { days: string[]; from: string; to: string }

/** Días visibles (semana, o mes completo con semanas enteras) y el rango ISO de Lima a consultar. */
export function rangeFor(view: CalendarView, anchor: string): CalendarRange {
  let first: string
  let count: number
  if (view === "week") {
    first = weekStart(anchor)
    count = 7
  } else {
    const monthFirst = `${anchor.slice(0, 7)}-01`
    first = weekStart(monthFirst)
    const nextMonth = addDays(monthFirst, 31).slice(0, 7) + "-01"
    const last = addDays(nextMonth, -1)
    count = Math.round((Date.parse(`${weekStart(last)}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86_400_000) + 7
  }
  const days = Array.from({ length: count }, (_, i) => addDays(first, i))
  return { days, from: toLimaISO(first, "00:00"), to: toLimaISO(addDays(first, count), "00:00") }
}

/** Mueve el ancla una semana o un mes. */
export function shiftAnchor(view: CalendarView, anchor: string, dir: -1 | 1): string {
  if (view === "week") return addDays(anchor, 7 * dir)
  const [y = 0, m = 1] = anchor.split("-").map(Number)
  const d = new Date(Date.UTC(y, m - 1 + dir, 1))
  return d.toISOString().slice(0, 10)
}

const monthFormat = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" })
const dayFormat = new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "numeric", timeZone: "UTC" })
const longDayFormat = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
const at = (date: string) => new Date(`${date}T12:00:00Z`)

const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const monthLabel = (date: string) => upperFirst(monthFormat.format(at(date)))
export const dayLabel = (date: string) => dayFormat.format(at(date))
export const longDayLabel = (date: string) => upperFirst(longDayFormat.format(at(date)))

export function rangeLabel(view: CalendarView, range: CalendarRange, anchor: string): string {
  if (view === "month") return monthLabel(anchor)
  const [first, last] = [range.days[0] ?? anchor, range.days[6] ?? anchor]
  return `${longDayLabel(first)} – ${longDayFormat.format(at(last))}`
}

export const KIND_LABEL: Record<CalEventKind, string> = { assignment: "Reservado", pending: "Pendiente", block: "Bloqueo" }

export const eventTimes = (e: CalEvent) => `${limaTimeOf(e.start)}–${limaTimeOf(e.end)}`

export type StayPhase = "in" | "stay" | "out"

/** Fase de una estadía (reserva que cruza días) en un día de Lima; `null` si cabe en un solo día o es un bloqueo. */
export function stayPhase(e: CalEvent, day: string): StayPhase | null {
  if (e.kind === "block" || e.days.length < 2) return null
  if (day === e.days[0]) return "in"
  if (day === e.days[e.days.length - 1]) return "out"
  return "stay"
}

/** Hora legible del evento en ese día: «Ingreso 14:00», «Estadía» o «Salida 12:00»; si no cruza días, «08:00–10:00». */
export function eventTimesOn(e: CalEvent, day: string): string {
  const phase = stayPhase(e, day)
  if (phase === "in") return `Ingreso ${limaTimeOf(e.start)}`
  if (phase === "out") return `Salida ${limaTimeOf(e.end)}`
  return phase === "stay" ? "Estadía" : eventTimes(e)
}
