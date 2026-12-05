import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { FormAlert, SelectField, StatusPanel, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useOrgUnits, useRegister } from "@/features/auth/hooks"
import { INSTITUTIONAL_DOMAIN, PASSWORD_POLICY, registerSchema, type RegisterForm } from "@/features/auth/schemas"
import { AuthCard } from "@/features/auth/components/auth-card"
import { Button } from "@/shared/components/ui/button"

export function RegisterPage() {
  const registerMutation = useRegister()
  const orgUnits = useOrgUnits()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { org_unit_id: "", position: "", phone: "" },
  })

  if (registerMutation.isSuccess) {
    return (
      <AuthCard title="Crear cuenta" wide>
        <StatusPanel title="Revisa tu correo institucional">
          <p>
            Si el correo corresponde a una cuenta que se pueda activar, te enviamos un enlace para continuar. El
            enlace tiene una vigencia limitada.
          </p>
          <p>
            <Link to="/ingresar" className="text-primary underline underline-offset-4">Ir a ingresar</Link>
          </p>
        </StatusPanel>
      </AuthCard>
    )
  }

  const onSubmit = ({ confirmPassword: _confirm, position, phone, ...values }: RegisterForm) =>
    registerMutation.mutate({ ...values, email: values.email.trim().toLowerCase(), position: position || null, phone: phone || null })

  return (
    <AuthCard title="Crear cuenta" description="Solo para personal de SENASA. Te enviaremos un enlace de activación a tu correo institucional." wide>
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormAlert message={registerMutation.isError ? errorMessage(registerMutation.error) : null} />
        <TextField label="Nombre completo" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
        <TextField
          label="Correo institucional"
          type="email"
          autoComplete="email"
          hint={`Debe terminar en ${INSTITUTIONAL_DOMAIN}.`}
          error={errors.email?.message}
          {...register("email")}
        />
        <SelectField
          label="Unidad orgánica"
          disabled={orgUnits.isPending}
          error={errors.org_unit_id?.message}
          {...register("org_unit_id")}
        >
          <option value="">{orgUnits.isPending ? "Cargando…" : "Selecciona una unidad"}</option>
          {orgUnits.data?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </SelectField>
        {orgUnits.isError && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-danger">
            No se pudieron cargar las unidades orgánicas.
            <Button type="button" variant="outline" size="sm" onClick={() => void orgUnits.refetch()}>
              Reintentar
            </Button>
          </div>
        )}
        <TextField label="Cargo" optional autoComplete="organization-title" error={errors.position?.message} {...register("position")} />
        <TextField label="Teléfono" optional type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_POLICY}
          error={errors.password?.message}
          {...register("password")}
        />
        <TextField
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Button type="submit" disabled={registerMutation.isPending}>
          {registerMutation.isPending ? "Enviando…" : "Crear cuenta"}
        </Button>
      </form>
      <p className="mt-6 text-sm">
        ¿Ya tienes cuenta?{" "}
        <Link to="/ingresar" className="text-primary underline underline-offset-4">Ingresar</Link>
      </p>
    </AuthCard>
  )
}
