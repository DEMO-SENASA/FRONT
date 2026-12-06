import { ChevronDownIcon, UserIcon } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"
import { useGuestLogout, useGuestSession } from "@/features/guest/hooks"
import type { Role } from "@/shared/api/types"
import { Badge } from "@/shared/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import { hasRole, useLogout, useMe } from "../hooks"

const ROLE_LABELS: Record<Role, string> = {
  SOLICITANTE: "Solicitante",
  REVISOR: "Área de Gestión",
  APROBADOR: "DELYC",
  ADMIN: "Administrador",
}

const triggerClass =
  "inline-flex min-h-11 max-w-64 items-center gap-2 rounded-md px-3 text-sm font-medium text-primary-foreground transition-colors outline-none hover:bg-primary-foreground/15 focus-visible:ring-2 focus-visible:ring-primary-foreground data-[state=open]:bg-primary-foreground/20"

function MenuTrigger({ label }: { label: string }) {
  return (
    <DropdownMenuTrigger className={triggerClass} title={label} aria-label={`Menú de usuario: ${label}`}>
      <UserIcon aria-hidden="true" className="size-5 shrink-0" />
      <span className="hidden min-w-0 max-w-44 truncate md:inline">{label}</span>
      <ChevronDownIcon aria-hidden="true" className="hidden size-4 shrink-0 md:block" />
    </DropdownMenuTrigger>
  )
}

function UserMenu() {
  const { data: me } = useMe()
  const logout = useLogout()
  if (!me) return null
  return (
    <DropdownMenu>
      <MenuTrigger label={me.full_name} />
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-1 font-normal">
          <p className="truncate text-sm font-semibold">{me.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">{me.email}</p>
          <span className="flex flex-wrap gap-1 pt-1">
            {me.roles.map((role) => (
              <Badge key={role} variant="secondary">
                {ROLE_LABELS[role as Role] ?? role}
              </Badge>
            ))}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/app">Mis solicitudes</Link>
        </DropdownMenuItem>
        {hasRole(me, "REVISOR", "APROBADOR", "ADMIN") && (
          <DropdownMenuItem asChild>
            <Link to="/gestion">Gestión</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={logout.isPending} onSelect={() => logout.mutate()}>
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function GuestMenu({ email }: { email: string }) {
  const logout = useGuestLogout()
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <MenuTrigger label={email} />
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-1 font-normal">
          <p className="text-xs text-muted-foreground">Correo verificado</p>
          <p className="truncate text-sm font-semibold">{email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/consultar">Mis solicitudes</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={logout.isPending}
          onSelect={() => logout.mutate(undefined, { onSettled: () => void navigate("/consultar") })}
        >
          Usar otro correo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function GuestOrLogin() {
  const { data: guest } = useGuestSession()
  if (guest) return <GuestMenu email={guest.email} />
  return <NavLinkLogin />
}

function NavLinkLogin() {
  return (
    <Link to="/ingresar" className={navLinkClass({ isActive: false })}>
      Ingresar
    </Link>
  )
}

/** Cuenta a la derecha de la barra: menú de usuario, menú de invitado verificado o "Ingresar". */
export function AccountMenu({ allowGuest = false }: { allowGuest?: boolean }) {
  const { data: me, isPending } = useMe()
  if (isPending) return null
  if (me) return <UserMenu />
  return allowGuest ? <GuestOrLogin /> : <NavLinkLogin />
}
