import { Building, UserRound } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { useMe } from "@/features/auth/hooks"
import { isService } from "@/features/catalog/services"
import { GuestFlow } from "@/features/guest/components/guest-flow"
import { useGuestLogout, useGuestSession } from "@/features/guest/hooks"
import { RequestWizard } from "@/features/requests/components/request-wizard"
import { PageHeader } from "@/pages/page-header"
import { Button } from "@/shared/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card"

const NEW_REQUEST = "/app/nueva"

export function RequestPage() {
  const { data: me } = useMe()
  const { data: session } = useGuestSession()
  const logout = useGuestLogout()
  const [params] = useSearchParams()
  const preset = params.get("servicio")
  const internalPath = isService(preset) ? `${NEW_REQUEST}?servicio=${preset}` : NEW_REQUEST

  // Con el correo verificado, el asistente ocupa la página (no el recuadro angosto del flujo de verificación).
  if (session) {
    return (
      <>
        <PageHeader title="Solicitar un espacio" />
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className="font-medium">
            Correo verificado: <span className="break-all">{session.email}</span>
          </p>
          <Button type="button" variant="outline" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>
            Usar otro correo
          </Button>
        </div>
        <div className="max-w-3xl">
          <RequestWizard mode="guest" />
        </div>
      </>
    )
  }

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
              <Link to={me ? internalPath : `/ingresar?next=${encodeURIComponent(internalPath)}`}>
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
