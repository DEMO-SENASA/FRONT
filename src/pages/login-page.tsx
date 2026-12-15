import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router"
import { FormAlert, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { useLogin } from "@/features/auth/hooks"
import { homeFor, safeNext } from "@/features/auth/redirect"
import { loginSchema, type LoginForm } from "@/features/auth/schemas"
import { ExpiredNotice } from "@/features/auth/components/expired-notice"
import { AuthCard } from "@/features/auth/components/auth-card"
import { Button } from "@/shared/components/ui/button"

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = (values: LoginForm) =>
    login.mutate(values, {
      onSuccess: (me) => void navigate(safeNext(params.get("next")) ?? homeFor(me), { replace: true }),
    })

  return (
    <AuthCard title="Ingresar" description="Acceso para personal de SENASA con cuenta institucional.">
      {params.get("motivo") === "expirada" && <ExpiredNotice message="Tu sesión venció por inactividad. Vuelve a ingresar." />}
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormAlert message={login.isError ? errorMessage(login.error) : null} />
        <TextField
          label="Correo institucional"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? "Ingresando…" : "Ingresar"}
        </Button>
      </form>
      <div className="mt-6 space-y-2 text-sm">
        <p>
          <Link to="/recuperar" className="text-primary underline underline-offset-4">¿Olvidaste tu contraseña?</Link>
        </p>
        <p>
          <Link to="/registro" className="text-primary underline underline-offset-4">Crear cuenta</Link>
        </p>
        <p className="text-muted-foreground">
          ¿No eres personal de SENASA?{" "}
          <Link to="/solicitar" className="text-primary underline underline-offset-4">Solicita como invitado.</Link>
        </p>
      </div>
    </AuthCard>
  )
}
