import type { SpaceOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"
import { dayLabel, longDayLabel, type CalEvent } from "../layout"
import { EventChip } from "./event-chip"

const forDay = (events: CalEvent[], day: string) => events.filter((e) => e.days.includes(day))

const empty = <span className="sr-only">Sin reservas</span>

/** Semana: una fila por espacio y una columna por día (las filas con bloqueos generales van arriba). */
export function WeekGrid({ days, spaces, events, today }: { days: string[]; spaces: SpaceOut[]; events: CalEvent[]; today: string }) {
  const general = events.filter((e) => e.spaceIds.length === 0)
  const rows = [
    ...(general.length ? [{ id: "all", label: "Todos los espacios", events: general }] : []),
    ...spaces.map((s) => ({
      id: s.id,
      label: s.name,
      events: events.filter((e) => e.spaceIds.includes(s.id)),
    })),
  ]
  const columns = { gridTemplateColumns: `9rem repeat(${days.length}, minmax(8rem, 1fr))` }
  return (
    <div role="region" aria-label="Calendario semanal" tabIndex={0} className="hidden overflow-x-auto rounded-md border bg-card md:block">
      <div role="table" aria-label="Reservas por espacio y día" className="min-w-max">
        <div role="row" className="grid border-b bg-muted text-sm font-medium" style={columns}>
          <div role="columnheader" className="sticky left-0 bg-muted px-2 py-2">Espacio</div>
          {days.map((d) => (
            <div key={d} role="columnheader" className={cn("px-2 py-2 capitalize", d === today && "text-brand underline")}>
              {dayLabel(d)}
            </div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.id} role="row" className="grid border-b last:border-b-0" style={columns}>
            <div role="rowheader" className="sticky left-0 bg-card px-2 py-2 text-sm font-medium">{row.label}</div>
            {days.map((d) => {
              const list = forDay(row.events, d)
              return (
                <div key={d} role="cell" className={cn("flex min-h-12 flex-col gap-1 border-l p-1", d === today && "bg-accent/50")}>
                  {list.length ? list.map((e) => <EventChip key={e.key} event={e} day={d} showSpace />) : empty}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

const MAX_PER_CELL = 3

/** Mes: cuadrícula de semanas; cada celda muestra pocas reservas y un acceso a la semana. */
export function MonthGrid({
  days,
  month,
  events,
  today,
  onOpenWeek,
}: {
  days: string[]
  month: string
  events: CalEvent[]
  today: string
  onOpenWeek: (day: string) => void
}) {
  return (
    <div role="region" aria-label="Calendario mensual" tabIndex={0} className="hidden overflow-x-auto rounded-md border bg-card md:block">
      <div className="grid min-w-[56rem] grid-cols-7">
        {days.slice(0, 7).map((d) => (
          <div key={d} className="border-b bg-muted px-2 py-2 text-sm font-medium capitalize">{dayLabel(d).split(" ")[0]}</div>
        ))}
        {days.map((d) => {
          const list = forDay(events, d)
          return (
            <div
              key={d}
              className={cn("min-h-28 space-y-1 border-b border-l p-1", d.slice(0, 7) !== month && "bg-muted/50 text-muted-foreground", d === today && "bg-accent/50")}
            >
              <p className="text-xs font-semibold">{Number(d.slice(8))}</p>
              {list.slice(0, MAX_PER_CELL).map((e) => (
                <EventChip key={e.key} event={e} day={d} showSpace />
              ))}
              {list.length > MAX_PER_CELL && (
                <Button type="button" variant="link" size="xs" onClick={() => onOpenWeek(d)}>
                  +{list.length - MAX_PER_CELL} más
                </Button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Móvil: lista de días con actividad, cada uno con sus reservas. */
export function Agenda({ days, events }: { days: string[]; events: CalEvent[] }) {
  const groups = days.map((d) => ({ day: d, list: forDay(events, d) })).filter((g) => g.list.length)
  return (
    <section aria-label="Agenda" className="space-y-4 md:hidden">
      {groups.length === 0 && (
        <p role="status" className="rounded-md border border-dashed py-8 text-center text-muted-foreground">
          No hay reservas ni bloqueos en este periodo.
        </p>
      )}
      {groups.map(({ day, list }) => (
        <div key={day}>
          <h3 className="mb-1 text-sm font-semibold">{longDayLabel(day)}</h3>
          <ul className="space-y-1">
            {list.map((e) => (
              <li key={e.key}>
                <EventChip event={e} day={day} showSpace />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
