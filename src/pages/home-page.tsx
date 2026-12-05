import { Link } from "react-router"
import { Building2, BedDouble, CarFront, ChefHat, Presentation, Utensils } from "lucide-react"
import type { ComponentType } from "react"
import { Button } from "@/shared/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card"

const spaces: { name: string; description: string; icon: ComponentType<{ className?: string }> }[] = [
  { name: "Auditorio", description: "Eventos, capacitaciones y reuniones con aforo amplio.", icon: Presentation },
  { name: "Cocina", description: "Cocina equipada para actividades institucionales.", icon: ChefHat },
  { name: "Comedor", description: "Ambiente para almuerzos y encuentros.", icon: Utensils },
  { name: "Hospedaje", description: "16 habitaciones para alojamiento temporal.", icon: BedDouble },
  { name: "Estacionamiento", description: "Espacios de estacionamiento para visitantes.", icon: CarFront },
]

export function HomePage() {
  return (
    <>
      <section className="rounded-xl bg-secondary px-6 py-10 sm:px-10 sm:py-14">
        <Building2 aria-hidden="true" className="mb-4 size-8 text-primary" />
        <h1 className="max-w-2xl text-3xl font-semibold text-secondary-foreground sm:text-4xl">
          Reserva de espacios SENASA
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-secondary-foreground">
          Solicita el uso de nuestros espacios y consulta el estado de tu solicitud con tu código, sin necesidad de crear una cuenta.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/solicitar">Solicitar un espacio</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/consultar">Consultar solicitud</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/ingresar">Ingresar como personal SENASA</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="espacios" className="mt-10">
        <h2 id="espacios" className="mb-4 text-xl font-semibold">Espacios disponibles</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map(({ name, description, icon: Icon }) => (
            <li key={name}>
              <Card className="h-full">
                <CardHeader>
                  <Icon aria-hidden="true" className="mb-2 size-6 text-primary" />
                  <CardTitle className="text-lg">{name}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
