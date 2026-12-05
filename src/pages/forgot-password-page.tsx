import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { FormAlert, StatusPanel, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useForgotPassword } from "@/features/auth/hooks"
import { forgotSchema, type ForgotForm } from "@/features/auth/schemas"
import { AuthCard } from "@/features/auth/components/auth-card"
import { Button } from "@/shared/components/ui/button"

export function ForgotPasswordPage() {
  const forgot = useForgotPassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) })

  return (
    <AuthCard title="Recuperar contraseña" description="Te enviaremos un enlace para crear una contraseña nueva.">
      {forgot.isSuccess ? (
        <StatusPanel title="Revisa tu correo">
          <p>Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.</p>
          <p>
            <Link to="/ingresar" className="text-primary underline underline-offset-4">Volver a ingresar</Link>
          </p>
        </StatusPanel>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit((v) => forgot.mutate(v))} noValidate>
          <FormAlert message={forgot.isError ? errorMessage(forgot.error) : null} />
          <TextField
            label="Correo institucional"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <Button type="submit" disabled={forgot.isPending}>
            {forgot.isPending ? "Enviando…" : "Enviar enlace"}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
