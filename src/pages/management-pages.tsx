import { AuditLog } from "@/features/management/components/audit-log"
import { StaffCalendar } from "@/features/calendar/components/staff-calendar"
import { BlocksManager } from "@/features/management/components/blocks-manager"
import { OrgUnitsManager } from "@/features/management/components/org-units-manager"
import { SettingsManager } from "@/features/management/components/settings-manager"
import { SpacesManager } from "@/features/management/components/spaces-manager"
import { PageHeader } from "./page-header"

export const CalendarPage = () => (
  <>
    <PageHeader title="Calendario" description="Reservas aprobadas y bloqueos por espacio. Activa «Mostrar pendientes» para ver lo que aún espera respuesta." />
    <StaffCalendar />
  </>
)

export const SpacesPage = () => (
  <>
    <PageHeader title="Espacios" description="Datos, horario y disponibilidad de cada espacio." />
    <SpacesManager />
  </>
)

export const BlocksPage = () => (
  <>
    <PageHeader title="Bloqueos" description="Cierres de espacios por mantenimiento u otros motivos." />
    <BlocksManager />
  </>
)

export const SettingsPage = () => (
  <>
    <PageHeader title="Parámetros" description="Reglas generales del sistema. Cada espacio puede definir las suyas." />
    <SettingsManager />
  </>
)

export const OrgUnitsPage = () => (
  <>
    <PageHeader title="Unidades orgánicas" description="Catálogo de unidades que eligen los usuarios internos." />
    <OrgUnitsManager />
  </>
)

export const AuditPage = () => (
  <>
    <PageHeader title="Auditoría" description="Registro de cambios de configuración: quién, cuándo y qué cambió." />
    <AuditLog />
  </>
)
