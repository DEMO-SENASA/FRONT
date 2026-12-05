import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useSearchParams } from "react-router"
import { FormAlert, StatusPanel, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useActivate } from "@/features/auth/hooks"
import { newPasswordSchema, PASSWORD_POLICY, type NewPasswordForm } from "@/features/auth/schemas"
import { AuthCard } from "@/features/auth/components/auth-card"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/ui/button"

const link = "text-primary underline underline-offset-4"

export function ActivatePage() {
  const token = useSearchParams()[0].get("token")
  const activate = useActivate()
  const [needsPassword, setNeedsPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordForm>({ resolver: zodResolver(newPasswordSchema) })

  const submit = (password?: string) => {
    if (!token) return
    activate.mutate(
      { token, password },
      {
        onError: (error) => {
          if (error instanceof ApiError && error.code === "PASSWORD_REQUIRED") setNeedsPassword(true)
        },
      },
    )
  }

  const tokenInvalid = activate.error instanceof ApiError && activate.error.code === "TOKEN_INVALID"
  const passwordRequired = activate.error instanceof ApiError && activate.error.code === "PASSWORD_REQUIRED"

  let body
  if (!token) {
    body = (
      <StatusPanel title="Enlace no válido">
        <p>El enlace de activación no es válido o está incompleto.</p>
        <p><Link to="/registro" className={link}>Crear cuenta</Link></p>
      </StatusPanel>
    )
  } else if (activate.isSuccess) {
    body = (
      <StatusPanel title="Cuenta activada">
        <p>Tu cuenta quedó activa. Ya puedes ingresar.</p>
        <p><Link to="/ingresar" className={link}>Ir a ingresar</Link></p>
      </StatusPanel>
    )
  } else if (tokenInvalid) {
    body = (
      <StatusPanel title="Enlace no válido">
        <p>{errorMessage(activate.error)}</p>
        <p><Link to="/registro" className={link}>Crear cuenta nuevamente</Link></p>
      </StatusPanel>
    )
  } else if (needsPassword) {
    body = (
      <form className="space-y-4" onSubmit={handleSubmit(({ password }) => submit(password))} noValidate>
        <p className="text-muted-foreground">Define una contraseña para terminar de activar tu cuenta.</p>
        <FormAlert message={activate.isError && !passwordRequired ? errorMessage(activate.error) : null} />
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
        <Button type="submit" disabled={activate.isPending}>
          {activate.isPending ? "Activando…" : "Activar cuenta"}
        </Button>
      </form>
    )
  } else {
    body = (
      <div className="space-y-4">
        <p className="text-muted-foreground">Confirma para activar tu cuenta institucional.</p>
        <FormAlert message={activate.isError ? errorMessage(activate.error) : null} />
        <Button type="button" disabled={activate.isPending} onClick={() => submit()}>
          {activate.isPending ? "Activando…" : "Activar cuenta"}
        </Button>
      </div>
    )
  }

  return (
    <AuthCard title="Activar cuenta">
      {body}
    </AuthCard>
  )
}
