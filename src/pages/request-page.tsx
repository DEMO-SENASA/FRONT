import { Building, UserRound } from "lucide-react"
import { Link } from "react-router"
import { useMe } from "@/features/auth/hooks"
import { GuestFlow } from "@/features/guest/components/guest-flow"
import { PageHeader } from "@/pages/page-header"
import { Button } from "@/shared/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card"

const NEW_REQUEST = "/app/nueva"

export function RequestPage() {
  const { data: me } = useMe()
  return (
    <>
      <PageHeader title="Solicitar un espacio" description="Elige cómo vas a presentar tu solicitud." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Building aria-hidden="true" className="mb-2 size-6 text-primary" />
            <CardTitle className="text-lg">
              <h2>Soy personal de SENASA</h2>
            </CardTitle>
            <CardDescription>Ingresa con tu cuenta institucional para registrar tu solicitud.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to={me ? NEW_REQUEST : `/ingresar?next=${encodeURIComponent(NEW_REQUEST)}`}>
                {me ? "Nueva solicitud" : "Ingresar y continuar"}
              </Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <UserRound aria-hidden="true" className="mb-2 size-6 text-primary" />
            <CardTitle className="text-lg">
              <h2>Soy externo (persona o entidad)</h2>
            </CardTitle>
            <CardDescription>No necesitas cuenta: verifica tu correo y continúa.</CardDescription>
          </CardHeader>
          <CardContent>
            <GuestFlow />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
