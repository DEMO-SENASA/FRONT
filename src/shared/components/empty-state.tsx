import type { ComponentType, ReactNode } from "react"

type Props = {
  icon: ComponentType<{ className?: string }>
  title: string
  description?: string
  /** Botón o enlace de la acción principal. */
  action?: ReactNode
}

/** Lista vacía: explica por qué y ofrece el siguiente paso. */
export function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <div className="space-y-3 rounded-lg border border-dashed bg-card p-8 text-center">
      <Icon aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
      <p className="font-medium">{title}</p>
      {description && <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  )
}
