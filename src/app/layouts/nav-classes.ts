import { cn } from "@/shared/lib/utils"

/** Clase común para enlaces de navegación (NavLink) sobre fondo primario. */
export const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/15 focus-visible:outline-primary-foreground",
    isActive && "bg-primary-foreground/20 underline decoration-2 underline-offset-8",
  )
