// Lima es UTC−5 todo el año (sin horario de verano), así que el desfase es fijo.
const LIMA_OFFSET_MINUTES = -5 * 60
const TIME_ZONE = "America/Lima"
const DAY_MS = 86_400_000
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** `YYYY-MM-DD` + `HH:MM` → ISO 8601 con offset de Lima. */
export function toLimaISO(date: string, time: string): string {
  return `${date}T${time}:00-05:00`
}

/** Instante (Date) de una fecha y hora de Lima. */
export function limaInstant(date: string, time: string): Date {
  return new Date(toLimaISO(date, time))
}

const pad = (n: number) => String(n).padStart(2, "0")

function limaShifted(instant: Date): Date {
  return new Date(instant.getTime() + LIMA_OFFSET_MINUTES * 60_000)
}

/** Fecha de calendario (`YYYY-MM-DD`) en Lima de un instante. */
export function limaDateOf(instant: Date): string {
  return limaShifted(instant).toISOString().slice(0, 10)
}

/** Hora (`HH:MM`) en Lima de un instante. */
export function limaTimeOf(instant: Date): string {
  return limaShifted(instant).toISOString().slice(11, 16)
}

export const todayInLima = (now: Date = new Date()): string => limaDateOf(now)

/** Suma días a una fecha `YYYY-MM-DD`. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

/** Primer instante en que puede empezar una reserva dada la anticipación mínima. */
export function minStartFor(minAdvanceMinutes: number, now: Date = new Date()): Date {
  return new Date(now.getTime() + minAdvanceMinutes * 60_000)
}

export const timeToMinutes = (time: string): number => {
  const [h = 0, m = 0] = time.split(":").map(Number)
  return h * 60 + m
}
export const minutesToTime = (minutes: number): string => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

/** Horas en pasos de 30 min desde `open` hasta `close`, ambos incluidos. */
export function halfHourSlots(open: string, close: string): string[] {
  const slots: string[] = []
  for (let m = timeToMinutes(open); m <= timeToMinutes(close); m += 30) slots.push(minutesToTime(m))
  return slots
}

const parts = new Intl.DateTimeFormat("es-PE", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function pieces(input: Date | string) {
  // Una fecha sin hora se interpreta a mediodía de Lima para que no cambie de día.
  const date = typeof input === "string" ? new Date(DATE_ONLY.test(input) ? toLimaISO(input, "12:00") : input) : input
  const map: Record<string, string> = {}
  for (const p of parts.formatToParts(date)) map[p.type] = p.value.replace(/\.$/, "")
  const hour = map.hour === "24" ? "00" : map.hour
  return { day: `${map.weekday} ${map.day} ${map.month} ${map.year}`, short: `${map.weekday} ${map.day} ${map.month}`, time: `${hour}:${map.minute}` }
}

/** p. ej. "lun 15 mar 2027". */
export const formatLimaDate = (input: Date | string): string => pieces(input).day

/** p. ej. "lun 15 mar 2027, 09:00". */
export function formatLimaDateTime(input: Date | string): string {
  const p = pieces(input)
  return `${p.day}, ${p.time}`
}

/** p. ej. "lun 15 mar 2027, 09:00–12:00" (mismo día de Lima). */
export function formatLimaRange(start: Date | string, end: Date | string): string {
  const s = pieces(start)
  return `${s.day}, ${s.time}–${pieces(end).time}`
}

/** p. ej. "sáb 5 dic, 17:49" (sin año). */
export function formatLimaShort(input: Date | string): string {
  const p = pieces(input)
  return `${p.short}, ${p.time}`
}
