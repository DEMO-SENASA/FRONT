import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { FormAlert, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/ui/button"
import { useGuestLogout, useGuestSession, useRequestCode, useVerifyCode } from "../hooks"
import { codeSchema, guestEmailSchema, type CodeForm, type GuestEmailForm } from "../schemas"

const RESEND_SECONDS = 60

function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null
  if (error instanceof ApiError && error.code === "USE_INSTITUTIONAL_LOGIN") {
    return (
      <div role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">
        {errorMessage(error)}{" "}
        <Link to="/ingresar" className="font-medium underline underline-offset-4">Ir a ingresar</Link>
      </div>
    )
  }
  return <FormAlert message={errorMessage(error)} />
}

/** Cuenta regresiva en segundos; `restart` la reinicia. */
function useCountdown() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (seconds <= 0) return
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [seconds])
  const restart = useCallback(() => setSeconds(RESEND_SECONDS), [])
  return [seconds, restart] as const
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const requestCode = useRequestCode()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GuestEmailForm>({ resolver: zodResolver(guestEmailSchema) })

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(({ email }) => {
        const normalized = email.trim().toLowerCase()
        requestCode.mutate(normalized, { onSuccess: () => onSent(normalized) })
      })}
    >
      <p className="text-sm text-muted-foreground">
        Te enviaremos un código de 6 dígitos para verificar tu correo.
      </p>
      <ErrorAlert error={requestCode.error} />
      <TextField label="Correo electrónico" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Button type="submit" disabled={requestCode.isPending}>
        {requestCode.isPending ? "Enviando…" : "Enviar código"}
      </Button>
    </form>
  )
}

function CodeStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const verify = useVerifyCode()
  const resend = useRequestCode()
  const [seconds, restart] = useCountdown()
  const [resent, setResent] = useState(false)
  // El código recién se envió al entrar a este paso.
  useEffect(restart, [restart])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CodeForm>({ resolver: zodResolver(codeSchema) })

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit(({ code }) => verify.mutate({ email, code }))}>
      <p className="text-sm text-muted-foreground">
        Enviamos un código a <strong className="text-foreground">{email}</strong>. Vence en pocos minutos.
      </p>
      <ErrorAlert error={verify.error ?? resend.error} />
      {resent && !resend.isError && (
        <p role="status" className="text-sm text-success">Te enviamos un código nuevo.</p>
      )}
      <TextField
        label="Código de verificación"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        error={errors.code?.message}
        {...register("code")}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={verify.isPending}>
          {verify.isPending ? "Verificando…" : "Verificar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={seconds > 0 || resend.isPending}
          onClick={() =>
            resend.mutate(email, {
              onSuccess: () => {
                setResent(true)
                restart()
              },
            })
          }
        >
          {seconds > 0 ? `Reenviar código (${seconds} s)` : "Reenviar código"}
        </Button>
        <Button type="button" variant="ghost" onClick={onChangeEmail}>
          Cambiar correo
        </Button>
      </div>
    </form>
  )
}

/** Verificación de correo para solicitantes externos (invitados). */
export function GuestFlow() {
  const { data: session, isPending } = useGuestSession()
  const logout = useGuestLogout()
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)

  if (isPending) return <p role="status" className="text-sm text-muted-foreground">Cargando…</p>

  if (session) {
    return (
      <div className="space-y-4">
        <p role="status" className="font-medium">
          Correo verificado: <span className="break-all">{session.email}</span>
        </p>
        <p className="text-sm text-muted-foreground">Aquí continuarás con el formulario de solicitud.</p>
        <Button
          type="button"
          variant="outline"
          disabled={logout.isPending}
          onClick={() => logout.mutate(undefined, { onSuccess: () => setPendingEmail(null) })}
        >
          Usar otro correo
        </Button>
      </div>
    )
  }

  return pendingEmail ? (
    <CodeStep email={pendingEmail} onChangeEmail={() => setPendingEmail(null)} />
  ) : (
    <EmailStep onSent={setPendingEmail} />
  )
}

