import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { SelectField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useSpaces } from "@/features/catalog/hooks"
import { SERVICE_INFO, SERVICES } from "@/features/catalog/services"
import type { Service } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Label } from "@/shared/components/ui/label"
import { todayInLima } from "@/shared/lib/lima-time"
import { cn } from "@/shared/lib/utils"
import { useCalendar } from "../hooks"
import { rangeFor, rangeLabel, shiftAnchor, toEvents, weekStart, type CalendarView } from "../layout"
import { Agenda, MonthGrid, WeekGrid } from "./calendar-grids"

const LEGEND = [
  { label: "Reservado", className: "border-success/50 bg-success-soft" },
  { label: "Pendiente", className: "border-dashed border-warning bg-warning-soft" },
  { label: "Bloqueo", className: "border-danger/50 bg-danger-soft" },
]

export function StaffCalendar() {
  const today = todayInLima()
  const [view, setView] = useState<CalendarView>("week")
  const [anchor, setAnchor] = useState(today)
  const [service, setService] = useState<Service | "">("")
  const [showPending, setShowPending] = useState(false)

  const range = rangeFor(view, anchor)
  const { data, isPending, isError, error, isFetching } = useCalendar({ from: range.from, to: range.to, service, includePending: showPending })
  const { data: allSpaces = [] } = useSpaces()
  const spaces = allSpaces.filter((s) => !service || s.service === service)
  const events = toEvents(data, showPending)

  const title = rangeLabel(view, range, anchor)
  const change = (next: CalendarView) => {
    setView(next)
    setAnchor((a) => (next === "week" ? weekStart(a) : a))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex items-center gap-1" role="group" aria-label="Navegación del calendario">
          <Button type="button" variant="outline" size="icon" aria-label="Anterior" onClick={() => setAnchor(shiftAnchor(view, anchor, -1))}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" onClick={() => setAnchor(today)}>Hoy</Button>
          <Button type="button" variant="outline" size="icon" aria-label="Siguiente" onClick={() => setAnchor(shiftAnchor(view, anchor, 1))}>
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <div className="flex gap-1" role="group" aria-label="Vista">
          {(["week", "month"] as const).map((v) => (
            <Button key={v} type="button" variant={view === v ? "default" : "outline"} aria-pressed={view === v} onClick={() => change(v)}>
              {v === "week" ? "Semana" : "Mes"}
            </Button>
          ))}
        </div>
        <div className="min-w-44">
          <SelectField label="Servicio" value={service} onChange={(e) => setService(e.target.value as Service | "")}>
            <option value="">Todos</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>{SERVICE_INFO[s].label}</option>
            ))}
          </SelectField>
        </div>
        <div className="flex min-h-9 items-center gap-2">
          <Checkbox id="show-pending" checked={showPending} onCheckedChange={(c) => setShowPending(c === true)} />
          <Label htmlFor="show-pending">Mostrar pendientes</Label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 aria-live="polite" className="text-lg font-semibold">{title}</h2>
        <ul aria-label="Leyenda" className="flex flex-wrap gap-3 text-xs">
          {LEGEND.filter((l) => showPending || l.label !== "Pendiente").map((l) => (
            <li key={l.label} className="flex items-center gap-1">
              <span aria-hidden="true" className={cn("inline-block size-3 rounded border", l.className)} />
              {l.label}
            </li>
          ))}
        </ul>
      </div>

      {isPending ? (
        <ListSkeleton label="Cargando calendario…" rows={6} />
      ) : isError ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{errorMessage(error)}</p>
      ) : (
        <div className={cn(isFetching && "opacity-70")}>
          {view === "week" ? (
            <WeekGrid days={range.days} spaces={spaces} events={events} today={today} />
          ) : (
            <MonthGrid
              days={range.days}
              month={anchor.slice(0, 7)}
              events={events}
              today={today}
              onOpenWeek={(day) => {
                setAnchor(day)
                setView("week")
              }}
            />
          )}
          <Agenda days={range.days.filter((d) => view === "week" || d.slice(0, 7) === anchor.slice(0, 7))} events={events} />
        </div>
      )}
    </div>
  )
}
