import type { ComponentProps } from "react"
import { cn } from "@/shared/lib/utils"

/** Bloque gris de carga; la animación se detiene con `prefers-reduced-motion`. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)} {...props} />
}

/** Esqueleto de lista con un mensaje accesible para lectores de pantalla. */
export function ListSkeleton({ label = "Cargando…", rows = 4 }: { label?: string; rows?: number }) {
  return (
    <div role="status" className="space-y-3 py-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}
