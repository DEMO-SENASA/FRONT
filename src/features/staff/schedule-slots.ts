import type { SpaceOut, StaffRequestDetailOut } from "@/shared/api/types"
import { halfHourSlots } from "@/shared/lib/lima-time"

const DEFAULT_HOURS = { open: "08:00", close: "21:00" }

/** Horario común de los espacios de la solicitud (el más estrecho); si el catálogo no los trae, el general. */
export function scheduleSlots(request: StaffRequestDetailOut, spaces: SpaceOut[]): string[] {
  const ids = new Set([...(request.items ?? []).map((i) => i.space.id), ...(request.space ? [request.space.id] : [])])
  const own = spaces.filter((s) => ids.has(s.id) && s.open_time && s.close_time)
  const open = own.map((s) => s.open_time.slice(0, 5)).sort().at(-1) ?? DEFAULT_HOURS.open
  const close = own.map((s) => s.close_time.slice(0, 5)).sort()[0] ?? DEFAULT_HOURS.close
  return halfHourSlots(open, close)
}
