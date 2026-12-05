import { PageHeader } from "@/pages/page-header"
import { Button } from "@/shared/components/ui/button"
import { Input } from "@/shared/components/ui/input"
import { Label } from "@/shared/components/ui/label"

export function LookupPage() {
  return (
    <div className="max-w-xl">
      <PageHeader title="Consultar solicitud" description="Ingresa el código que recibiste al registrar tu solicitud." />
      {/* Placeholder: la consulta real llega en una fase posterior. */}
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div className="space-y-2">
          <Label htmlFor="codigo">Código de solicitud</Label>
          <Input id="codigo" name="codigo" autoComplete="off" />
        </div>
        <Button type="submit">Consultar</Button>
      </form>
    </div>
  )
}
