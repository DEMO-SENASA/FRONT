import { cn } from "@/shared/lib/utils"

/** Clase común para enlaces de navegación (NavLink). */
export const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
    isActive ? "bg-secondary text-secondary-foreground" : "text-foreground",
  )
