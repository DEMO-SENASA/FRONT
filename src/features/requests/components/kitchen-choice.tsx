import { KITCHEN_CHOICES, type KitchenChoice } from "@/features/catalog/services"
import { cn } from "@/shared/lib/utils"

type Props = { value: KitchenChoice; onChange: (value: KitchenChoice) => void }

/** Elección entre cocina, comedor o ambos en una misma solicitud. */
export function KitchenChoiceField({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">¿Qué espacios necesitas?</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {KITCHEN_CHOICES.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center rounded-md border bg-card px-3 py-2 text-center text-sm font-medium transition-colors hover:bg-accent",
              "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
              value === choice.value && "border-primary bg-accent ring-1 ring-primary",
            )}
          >
            <input
              type="radio"
              name="kitchen-choice"
              value={choice.value}
              checked={value === choice.value}
              className="sr-only"
              onChange={() => onChange(choice.value)}
            />
            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
