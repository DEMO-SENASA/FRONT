import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { FormAlert, StatusPanel, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useResetPassword } from "@/features/auth/hooks"
import { newPasswordSchema, PASSWORD_POLICY, type NewPasswordForm } from "@/features/auth/schemas"
import { AuthCard } from "@/features/auth/components/auth-card"
import { Button } from "@/shared/components/ui/button"
import { useUrlToken } from "@/shared/hooks/use-url-token"
import { ApiError } from "@/shared/api/client"

export function ResetPasswordPage() {
  const token = useUrlToken("token")
  const reset = useResetPassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordForm>({ resolver: zodResolver(newPasswordSchema) })

  const invalidLink = !token || (reset.error instanceof ApiError && reset.error.code === "TOKEN_INVALID")

  return (
    <AuthCard title="Restablecer contraseña">
      {reset.isSuccess ? (
        <StatusPanel title="Contraseña actualizada">
          <p>Ya puedes ingresar con tu nueva contraseña.</p>
          <p>
            <Link to="/ingresar" className="text-primary underline underline-offset-4">Ir a ingresar</Link>
          </p>
        </StatusPanel>
      ) : invalidLink ? (
        <StatusPanel title="Enlace no válido">
          <p>{token ? errorMessage(reset.error) : "El enlace no es válido o está incompleto."}</p>
          <p>
            <Link to="/recuperar" className="text-primary underline underline-offset-4">Solicitar un enlace nuevo</Link>
          </p>
        </StatusPanel>
      ) : (
        <form
          className="space-y-4"
          onSubmit={handleSubmit(({ password }) => reset.mutate({ token, password }))}
          noValidate
        >
          <FormAlert message={reset.isError ? errorMessage(reset.error) : null} />
          <TextField
            label="Contraseña nueva"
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
          <Button type="submit" disabled={reset.isPending}>
            {reset.isPending ? "Guardando…" : "Guardar contraseña"}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
