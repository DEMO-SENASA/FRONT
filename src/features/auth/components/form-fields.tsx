import { useId, type ComponentProps, type ReactNode } from "react"
import { Input } from "@/shared/components/ui/input"
import { Label } from "@/shared/components/ui/label"
import { cn } from "@/shared/lib/utils"

type FieldProps = { label: string; error?: string; hint?: string; optional?: boolean }

function FieldShell({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: FieldProps & { id: string; children: (describedBy: string | undefined) => ReactNode }) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
      </Label>
      {children([hintId, errorId].filter(Boolean).join(" ") || undefined)}
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, error, hint, optional, id, ...props }: FieldProps & ComponentProps<"input">) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      {(describedBy) => <Input id={fieldId} aria-invalid={!!error} aria-describedby={describedBy} {...props} />}
    </FieldShell>
  )
}

export function TextAreaField({ label, error, hint, optional, id, className, ...props }: FieldProps & ComponentProps<"textarea">) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      {(describedBy) => (
        <textarea
          id={fieldId}
          rows={3}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cn(
            "w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-base shadow-xs outline-none md:text-sm",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
            className,
          )}
          {...props}
        />
      )}
    </FieldShell>
  )
}

export function SelectField({
  label,
  error,
  hint,
  optional,
  id,
  className,
  children,
  ...props
}: FieldProps & ComponentProps<"select">) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      {(describedBy) => (
        <select
          id={fieldId}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cn(
            "h-9 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-base shadow-xs outline-none md:text-sm",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
            className,
          )}
          {...props}
        >
          {children}
        </select>
      )}
    </FieldShell>
  )
}

/** Aviso general de un formulario (errores del servidor). */
export function FormAlert({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <div role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">
      {message}
    </div>
  )
}

/** Mensaje de resultado (éxito o información) para un flujo completado. */
export function StatusPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="space-y-3 rounded-md border bg-card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 text-sm text-muted-foreground">{children}</div>
    </div>
  )
}
