import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { FormAlert, SelectField, TextField } from "@/features/auth/components/form-fields"
import { useOrgUnits } from "@/features/auth/hooks"
import type { MeOut } from "@/shared/api/types"
import { Checkbox } from "@/shared/components/ui/checkbox"
import { Label } from "@/shared/components/ui/label"
import { CONSENT_TEXT, DOC_TYPES, requesterSchema, type RequesterValues } from "../schemas"
import { StepActions, SummaryList } from "./wizard-ui"

type Common = { serverError?: string | null; onBack: () => void }

function OrgUnitSelect({ label, emptyLabel, value, onChange, optional }: { label: string; emptyLabel: string; value: string; onChange: (v: string) => void; optional?: boolean }) {
  const units = useOrgUnits()
  return (
    <SelectField label={label} optional={optional} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {units.data?.map((u) => (
        <option key={u.id} value={u.id}>{u.name}</option>
      ))}
    </SelectField>
  )
}

/** Solicitante interno: sus datos de la cuenta (solo lectura) y la unidad orgánica editable. */
export function StepInternalRequester({ me, orgUnitId, serverError, onBack, onNext }: Common & { me: MeOut | null | undefined; orgUnitId: string; onNext: (orgUnitId: string) => void }) {
  const [unit, setUnit] = useState(orgUnitId || me?.org_unit?.id || "")
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onNext(unit)
      }}
    >
      <FormAlert message={serverError} />
      <p className="text-sm text-muted-foreground">Usaremos los datos de tu cuenta.</p>
      <SummaryList
        rows={[
          ["Nombre", me?.full_name ?? "—"],
          ["Correo", me?.email ?? "—"],
          ["Teléfono", me?.phone ?? "No registrado"],
        ]}
      />
      <OrgUnitSelect label="Unidad orgánica" emptyLabel="Sin unidad" value={unit} onChange={setUnit} />
      <StepActions onBack={onBack} />
    </form>
  )
}

/** Solicitante externo (invitado): datos de contacto, documento y consentimiento (Ley 29733). */
export function StepGuestRequester({ email, value, serverError, onBack, onNext }: Common & { email: string; value: RequesterValues; onNext: (v: RequesterValues) => void }) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RequesterValues>({ resolver: zodResolver(requesterSchema), defaultValues: value })
  const orgUnit = useWatch({ control, name: "org_unit_id" })

  return (
    <form onSubmit={handleSubmit(onNext)} noValidate className="space-y-5">
      <FormAlert message={serverError} />
      <p className="text-sm text-muted-foreground">
        Correo verificado: <strong className="break-all text-foreground">{email}</strong>
      </p>
      <TextField label="Nombre completo" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
      <TextField label="Teléfono" type="tel" autoComplete="tel" inputMode="tel" error={errors.phone?.message} {...register("phone")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Tipo de documento" {...register("doc_type")}>
          {DOC_TYPES.map((d) => (
            <option key={d} value={d}>{d === "PASAPORTE" ? "Pasaporte" : d}</option>
          ))}
        </SelectField>
        <TextField label="Número de documento" inputMode="numeric" error={errors.doc_number?.message} {...register("doc_number")} />
      </div>
      <TextField label="Entidad u organización" autoComplete="organization" error={errors.organization_name?.message} {...register("organization_name")} />
      <OrgUnitSelect optional label="Unidad de SENASA que respalda tu solicitud" emptyLabel="Ninguna / no lo sé" value={orgUnit} onChange={(v) => setValue("org_unit_id", v)} />
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Controller
            control={control}
            name="consent"
            render={({ field }) => (
              <Checkbox id="consent" checked={field.value} aria-invalid={!!errors.consent} onCheckedChange={(v) => field.onChange(v === true)} className="mt-1" />
            )}
          />
          <Label htmlFor="consent" className="font-normal leading-snug">{CONSENT_TEXT}</Label>
        </div>
        {errors.consent && <p className="text-sm text-danger">{errors.consent.message}</p>}
      </div>
      <StepActions onBack={onBack} />
    </form>
  )
}
