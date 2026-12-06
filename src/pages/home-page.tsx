import { Building2 } from "lucide-react"
import { Link } from "react-router"
import { useSpaces } from "@/features/catalog/hooks"
import { groupByService, isKitchenCard, KITCHEN_DINING_INFO, mergeKitchenGroups, SERVICE_INFO, SERVICES, serviceCapacity, type ServiceGroup } from "@/features/catalog/services"
import { Button } from "@/shared/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card"

// Respaldo si la API no responde: solo nombre y descripción.
const FALLBACK: ServiceGroup[] = SERVICES.map((service) => ({ service, spaces: [], external: false }))

export function HomePage() {
  const { data } = useSpaces()
  const groups = mergeKitchenGroups(data && data.length > 0 ? groupByService(data) : FALLBACK)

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
        </div>
      </section>

      <section aria-labelledby="espacios" className="mt-10">
        <h2 id="espacios" className="mb-4 text-xl font-semibold">Espacios disponibles</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => {
            const { label, description, icon: Icon } = isKitchenCard(group) ? KITCHEN_DINING_INFO : SERVICE_INFO[group.service]
            const capacity = serviceCapacity(group)
            return (
              <li key={group.service}>
                <Link
                  to={`/solicitar?servicio=${group.service}`}
                  className="block h-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <Card className="h-full transition-colors hover:bg-accent motion-reduce:transition-none">
                    <CardHeader>
                      <Icon aria-hidden="true" className="mb-2 size-6 text-primary" />
                      <CardTitle className="text-lg">{label}</CardTitle>
                      <CardDescription>
                        {group.service === "HOSPEDAJE" && group.spaces.length > 0
                          ? `${group.spaces.length} habitaciones para alojamiento temporal.`
                          : group.service === "ESTACIONAMIENTO" && capacity !== null
                            ? `${description} · ${capacity} plazas`
                            : description}
                      </CardDescription>
                      {((capacity !== null && group.service !== "ESTACIONAMIENTO") || group.external) && (
                        <p className="text-sm text-muted-foreground">
                          {capacity !== null && group.service !== "ESTACIONAMIENTO" && `Capacidad: ${capacity} personas`}
                          {capacity !== null && group.service !== "ESTACIONAMIENTO" && group.external && " · "}
                          {group.external && <span className="font-medium text-success">Disponible para externos</span>}
                        </p>
                      )}
                      <p aria-hidden="true" className="pt-1 text-sm font-medium text-primary">Solicitar →</p>
                    </CardHeader>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
