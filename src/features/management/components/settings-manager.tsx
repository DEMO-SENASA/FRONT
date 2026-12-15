import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { FormAlert, TextField } from "@/features/auth/components/form-fields"
import { errorMessage } from "@/features/auth/error-messages"
import type { SettingOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { ListSkeleton } from "@/shared/components/ui/skeleton"
import { Label } from "@/shared/components/ui/label"
import { humanMinutes } from "../format"
import { useSettings, useUpdateSetting } from "../hooks"
import { settingSchema, settingValue } from "../schemas"
import { SETTINGS_META, type SettingMeta } from "../settings-meta"

function SettingRow({ setting, meta }: { setting: SettingOut; meta: SettingMeta }) {
  const update = useUpdateSetting()
  const initial = String(setting.value)
  const form = useForm<{ value: string }>({ resolver: zodResolver(settingSchema(meta.kind)), defaultValues: { value: initial } })
  const current = useWatch({ control: form.control, name: "value" })
  const error = form.formState.errors.value?.message

  const submit = form.handleSubmit(({ value }) =>
    update.mutate(
      { key: setting.key, value: settingValue(meta.kind, value) },
      {
        onSuccess: (saved) => {
          form.reset({ value: String(saved.value) })
          toast.success(`«${meta.label}» actualizado.`)
        },
      },
    ),
  )

  const readable =
    meta.kind === "minutes" && /^\d+$/.test(current) ? `Equivale a ${humanMinutes(Number(current))}.` : ""
  const hint = [meta.hint, readable].filter(Boolean).join(" ") || undefined

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-3 rounded-md border bg-card p-3">
      <div className="min-w-64 flex-1">
        {meta.kind === "bool" ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id={`setting-${setting.key}`}
                checked={current === "true"}
                onCheckedChange={(c) => form.setValue("value", c === true ? "true" : "false", { shouldDirty: true })}
              />
              <Label htmlFor={`setting-${setting.key}`}>{meta.label}</Label>
            </div>
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
          </div>
        ) : (
          <TextField
            label={meta.label}
            hint={hint}
            error={error}
            type={meta.kind === "time" ? "time" : meta.kind === "email" ? "email" : meta.kind === "domain" ? "text" : "number"}
            inputMode={meta.kind === "minutes" || meta.kind === "hours" ? "numeric" : undefined}
            min={meta.kind === "minutes" || meta.kind === "hours" ? 0 : undefined}
            {...form.register("value")}
          />
        )}
        <FormAlert message={update.isError ? errorMessage(update.error) : null} />
      </div>
      <Button type="submit" disabled={!form.formState.isDirty || update.isPending}>
        {update.isPending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  )
}

export function SettingsManager() {
  const { data, isPending, isError, error } = useSettings()
  if (isPending) return <ListSkeleton label="Cargando parámetros…" />
  if (isError) return <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{errorMessage(error)}</p>
  const byKey = new Map(data.map((s) => [s.key, s]))
  return (
    <div className="max-w-3xl space-y-3">
      {Object.entries(SETTINGS_META).flatMap(([key, meta]) => {
        const setting = byKey.get(key)
        return setting ? [<SettingRow key={`${key}-${String(setting.value)}`} setting={setting} meta={meta} />] : []
      })}
    </div>
  )
}
