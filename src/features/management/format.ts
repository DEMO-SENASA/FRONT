/** 90 → "1 h 30 min"; 180 → "3 h"; 45 → "45 min". */
export function humanMinutes(total: number): string {
  if (!Number.isFinite(total)) return ""
  const h = Math.floor(total / 60)
  const m = total % 60
  return [h ? `${h} h` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ")
}

export const shortTime = (time: string | null | undefined) => (time ? time.slice(0, 5) : "")
