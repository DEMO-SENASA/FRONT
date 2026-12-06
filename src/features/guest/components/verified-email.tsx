import { useGuestLogout } from "../hooks"

/** Una sola línea: "Verificado: correo · Cambiar". */
export function VerifiedEmail({ email, onChanged }: { email: string; onChanged?: () => void }) {
  const logout = useGuestLogout()
  return (
    <p role="status" className="mb-4 flex flex-wrap items-center gap-x-2 text-sm">
      <span>
        Verificado: <strong className="break-all font-medium">{email}</strong>
      </span>
      <span aria-hidden="true" className="text-muted-foreground">·</span>
      <button
        type="button"
        disabled={logout.isPending}
        aria-label="Cambiar correo"
        onClick={() => logout.mutate(undefined, { onSettled: onChanged })}
        className="inline-flex min-h-11 items-center rounded-md px-1 font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:min-h-8"
      >
        Cambiar
      </button>
    </p>
  )
}
