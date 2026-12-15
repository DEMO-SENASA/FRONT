import { useState } from "react"
import { FormAlert, TextAreaField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import { ApiError } from "@/shared/api/client"
import type { RequestStatus } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import type { RequestScope } from "../api"
import { useCancelRequest } from "../hooks"
import { advanceText } from "../schedule"

const MIN = 3
const MAX = 500

function cancelErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "CANCEL_TOO_LATE") {
      const minutes = (error.details as { cancel_min_minutes?: number } | null)?.cancel_min_minutes
      return `Ya no puedes cancelar esta reserva: solo se puede cancelar hasta ${minutes ? advanceText(minutes) : "unas horas"} antes del inicio.`
    }
    if (error.code === "INVALID_TRANSITION") return "La solicitud cambió de estado y ya no se puede cancelar. Actualiza la página."
    if (error.code === "REQUEST_ANONYMIZED") return "Esta solicitud ya fue anonimizada y no admite cambios."
    if (error.code === "REQUEST_NOT_FOUND") return "El enlace no es válido o ya venció."
    if (error.code === "RATE_LIMITED") return "Demasiados intentos. Espera un momento e inténtalo de nuevo."
  }
  return errorMessage(error)
}

export type TooLateDetails = { cancel_min_minutes?: number; cancel_deadline?: string | null; extraordinary_cancel_email?: string | null }

type Props = {
  scope: RequestScope
  code: string
  status: RequestStatus
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Se llama si el servidor responde que el plazo venció con la página abierta. */
  onTooLate?: (details: TooLateDetails) => void
}

export function CancelRequestDialog({ scope, code, status, open, onOpenChange, onTooLate }: Props) {
  const cancel = useCancelRequest(scope)
  const [reason, setReason] = useState("")
  const [invalid, setInvalid] = useState(false)
  const trimmed = reason.trim()

  function change(next: boolean) {
    if (!next) {
      setReason("")
      setInvalid(false)
      cancel.reset()
    }
    onOpenChange(next)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (trimmed.length < MIN || trimmed.length > MAX) return setInvalid(true)
    cancel.mutate(trimmed, {
      onSuccess: () => change(false),
      onError: (error) => {
        if (onTooLate && error instanceof ApiError && error.code === "CANCEL_TOO_LATE") {
          onTooLate((error.details as TooLateDetails | null) ?? {})
          change(false)
        }
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cancelar solicitud {code}</DialogTitle>
            <DialogDescription>
              {status === "APROBADA"
                ? "Solo puedes cancelar hasta 3 horas antes del inicio. Al cancelar, el espacio queda libre para otras personas."
                : "Al cancelar, la solicitud deja de tramitarse. Esta acción no se puede deshacer."}
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={cancel.error ? cancelErrorMessage(cancel.error) : null} />
          <TextAreaField
            label="Motivo de la cancelación"
            value={reason}
            maxLength={MAX}
            onChange={(e) => setReason(e.target.value)}
            error={invalid && (trimmed.length < MIN || trimmed.length > MAX) ? `Escribe un motivo de ${MIN} a ${MAX} caracteres.` : undefined}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => change(false)} disabled={cancel.isPending}>
              Volver
            </Button>
            <Button type="submit" variant="destructive" disabled={cancel.isPending}>
              {cancel.isPending ? "Cancelando…" : "Cancelar solicitud"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
