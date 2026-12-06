import type { RequestStatus, StaffRequestItemOut } from "@/shared/api/types"
import { IN_PROGRESS } from "@/features/requests/status"

export type DueLevel = "ok" | "warning" | "overdue"
/** `title`/`amount` son las dos líneas del texto (`text` = ambas juntas). */
export type DueInfo = { level: DueLevel; text: string; title: string; amount: string }

/** Minutos que quedan para que el semáforo pase a ámbar. */
export const WARNING_MINUTES = 60

/** "45 min", "2 h", "1 h 30 min", "3 d". */
export function durationText(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  if (minutes < 60) return `${minutes} min`
  if (minutes < 24 * 60) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m ? `${h} h ${m} min` : `${h} h`
  }
  return `${Math.floor(minutes / (24 * 60))} d`
}

/** Semáforo del plazo de respuesta: verde > 60 min, ámbar ≤ 60 min, rojo vencida. `null` si no hay plazo vigente. */
export function dueInfo(item: Pick<StaffRequestItemOut, "status" | "is_overdue" | "minutes_to_due">): DueInfo | null {
  if (!IN_PROGRESS.includes(item.status as RequestStatus)) return null
  const minutes = item.minutes_to_due
  if (item.is_overdue || (minutes != null && minutes < 0)) {
    const late = Math.abs(minutes ?? 0)
    const amount = late < 1 ? "menos de 1 min" : durationText(late)
    return { level: "overdue", text: `Vencida hace ${amount}`, title: "Vencida", amount: `hace ${amount}` }
  }
  if (minutes == null) return null
  const amount = minutes < 1 ? "menos de 1 min" : durationText(minutes)
  return { level: minutes <= WARNING_MINUTES ? "warning" : "ok", text: `Vence en ${amount}`, title: "Vence en", amount }
}

export const DUE_CLASSES: Record<DueLevel, string> = {
  ok: "border-success/40 bg-success-soft text-success",
  warning: "border-warning/40 bg-warning-soft text-warning",
  overdue: "border-danger/40 bg-danger-soft text-danger",
}
