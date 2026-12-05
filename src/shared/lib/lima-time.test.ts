import { describe, expect, it } from "vitest"
import {
  addDays,
  formatLimaDate,
  formatLimaDateTime,
  formatLimaRange,
  halfHourSlots,
  limaDateOf,
  minStartFor,
  todayInLima,
  toLimaISO,
} from "./lima-time"

describe("lima-time", () => {
  it("arma ISO con offset de Lima", () => {
    expect(toLimaISO("2027-03-15", "09:00")).toBe("2027-03-15T09:00:00-05:00")
  })

  it("calcula el día de Lima aunque UTC ya cambió de día", () => {
    expect(todayInLima(new Date("2027-03-16T03:00:00Z"))).toBe("2027-03-15")
    expect(limaDateOf(new Date("2027-03-16T05:00:00Z"))).toBe("2027-03-16")
  })

  it("suma días y cruza de mes", () => {
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01")
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28")
  })

  it("genera franjas de 30 minutos", () => {
    const slots = halfHourSlots("08:00", "21:00")
    expect(slots[0]).toBe("08:00")
    expect(slots[1]).toBe("08:30")
    expect(slots.at(-1)).toBe("21:00")
    expect(slots).toHaveLength(27)
  })

  it("aplica la anticipación mínima", () => {
    const now = new Date("2027-03-15T12:00:00Z")
    expect(minStartFor(1440, now).toISOString()).toBe("2027-03-16T12:00:00.000Z")
  })

  it("formatea fechas y rangos en español", () => {
    expect(formatLimaDate("2027-03-15")).toBe("lun 15 mar 2027")
    expect(formatLimaDateTime("2027-03-15T09:00:00-05:00")).toBe("lun 15 mar 2027, 09:00")
    expect(formatLimaRange("2027-03-15T09:00:00-05:00", "2027-03-15T12:00:00-05:00")).toBe("lun 15 mar 2027, 09:00–12:00")
  })
})
