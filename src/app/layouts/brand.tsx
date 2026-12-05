import { Link } from "react-router"

export function Brand({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="font-heading text-base font-semibold text-primary sm:text-lg">
      SENASA <span aria-hidden="true">·</span> Reserva de espacios
    </Link>
  )
}
