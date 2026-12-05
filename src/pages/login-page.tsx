import { PageHeader } from "@/pages/page-header"
import { Button } from "@/shared/components/ui/button"
import { Input } from "@/shared/components/ui/input"
import { Label } from "@/shared/components/ui/label"

export function LoginPage() {
  return (
    <div className="max-w-xl">
      <PageHeader title="Ingresar" description="Acceso para personal de SENASA con cuenta institucional." />
      {/* Placeholder: la autenticación real llega en la Fase 2. */}
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div className="space-y-2">
          <Label htmlFor="usuario">Usuario</Label>
          <Input id="usuario" name="usuario" autoComplete="username" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="clave">Contraseña</Label>
          <Input id="clave" name="clave" type="password" autoComplete="current-password" />
        </div>
        <Button type="submit">Ingresar</Button>
      </form>
    </div>
  )
}
