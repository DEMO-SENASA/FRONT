import { Link as LinkIcon, Mail } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { useMe } from "@/features/auth/hooks"
import { GuestFlow } from "@/features/guest/components/guest-flow"
import { useGuestLogout, useGuestSession } from "@/features/guest/hooks"
import { RequestList } from "@/features/requests/components/request-list"
import { useGuestRequests } from "@/features/requests/hooks"
import { PageHeader } from "@/pages/page-header"
import { Button } from "@/shared/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card"

function GuestRequests({ email }: { email: string }) {
  const logout = useGuestLogout()
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useGuestRequests(page)
  return (
    <>
      <PageHeader title="Tus solicitudes" />
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className="font-medium">
          Correo verificado: <span className="break-all">{email}</span>
        </p>
        <Button type="button" variant="outline" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>
          Usar otro correo
        </Button>
      </div>
      <div className="max-w-3xl">
        <RequestList
          page={page}
          onPage={setPage}
          data={data}
          loading={isLoading}
          error={error}
          detailPath={(r) => `/consultar/${r.code}`}
          empty={
            <div className="space-y-3 rounded-lg border border-dashed bg-card p-8 text-center">
              <p className="font-medium">Aún no tienes solicitudes con este correo.</p>
              <Button asChild>
                <Link to="/solicitar">Solicitar un espacio</Link>
              </Button>
            </div>
          }
        />
      </div>
    </>
  )
}

export function LookupPage() {
  const { data: session } = useGuestSession()
  const { data: me } = useMe()

  if (session) return <GuestRequests email={session.email} />

  return (
    <>
      <PageHeader title="Consultar solicitud" description="Hay dos formas de ver el estado de tu solicitud." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <LinkIcon aria-hidden="true" className="mb-2 size-6 text-primary" />
            <CardTitle className="text-lg">
              <h2>Abre el enlace que te enviamos por correo</h2>
            </CardTitle>
            <CardDescription>
              Al registrar tu solicitud te enviamos un correo con un enlace de seguimiento. Ábrelo para ver el estado o cancelarla.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <Mail aria-hidden="true" className="mb-2 size-6 text-primary" />
            <CardTitle className="text-lg">
              <h2>Verifica tu correo con un código</h2>
            </CardTitle>
            <CardDescription>Verás todas tus solicitudes y podrás corregir las observadas.</CardDescription>
          </CardHeader>
          <CardContent>
            <GuestFlow />
          </CardContent>
        </Card>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        ¿Eres personal de SENASA?{" "}
        <Link to={me ? "/app" : "/ingresar?next=%2Fapp"} className="font-medium text-primary underline underline-offset-4">
          {me ? "Ve a Mis solicitudes" : "Ingresa para ver tus solicitudes"}
        </Link>
      </p>
    </>
  )
}
