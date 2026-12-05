import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader } from "@/shared/components/ui/card"
import { cn } from "@/shared/lib/utils"

/** Tarjeta centrada para las pantallas de autenticación; el título (h1) va dentro. */
export function AuthCard({
  title,
  description,
  wide = false,
  children,
}: {
  title: string
  description?: ReactNode
  wide?: boolean
  children: ReactNode
}) {
  return (
    <Card className={cn("mx-auto w-full", wide ? "max-w-xl" : "max-w-md")}>
      <CardHeader>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
