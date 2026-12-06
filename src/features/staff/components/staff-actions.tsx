import { useState } from "react"
import type { StaffRequestDetailOut } from "@/shared/api/types"
import { Button } from "@/shared/components/ui/button"
import { SIMPLE_ACTIONS, type SimpleAction } from "../actions"
import { ApproveDialog, RescheduleDialog, SimpleActionDialog } from "./action-dialogs"

type ActionName = SimpleAction | "approve" | "reschedule"

const LABELS: Record<ActionName, string> = {
  "start-review": "Tomar en revisión",
  observe: "Observar",
  forward: "Derivar a DELYC",
  approve: "Aprobar",
  reject: "Rechazar",
  cancel: "Cancelar",
  reschedule: "Reprogramar",
}
const ORDER: ActionName[] = ["start-review", "approve", "forward", "observe", "reschedule", "reject", "cancel"]
const DESTRUCTIVE: ActionName[] = ["reject", "cancel"]

/** Botones de las acciones que el BACK permite (`allowed_actions`) y su diálogo. */
export function StaffActions({ request, onDone }: { request: StaffRequestDetailOut; onDone?: (message: string) => void }) {
  const [active, setActive] = useState<ActionName | null>(null)
  const allowed = ORDER.filter((a) => request.allowed_actions.includes(a))
  // El diálogo sigue montado aunque la acción deje la solicitud sin más acciones (para completar su aviso).
  if (allowed.length === 0 && !active) return null
  const close = (open: boolean) => !open && setActive(null)
  return (
    <>
      {allowed.length > 0 && (
        // Barra fija al borde inferior (con safe-area en móvil); queda al final del detalle para que `sticky` aplique.
        <section
          aria-label="Acciones"
          className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-2 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:-mx-8 md:px-8"
        >
          {allowed.map((a) => (
            <Button key={a} type="button" className="min-h-11 flex-1 sm:flex-none" variant={a === "approve" || a === "start-review" ? "default" : DESTRUCTIVE.includes(a) ? "destructive" : "outline"} onClick={() => setActive(a)}>
              {LABELS[a]}
            </Button>
          ))}
        </section>
      )}
      {active === "approve" && <ApproveDialog request={request} open onOpenChange={close} onDone={onDone} />}
      {active === "reschedule" && <RescheduleDialog request={request} open onOpenChange={close} />}
      {active && active in SIMPLE_ACTIONS && <SimpleActionDialog action={active as SimpleAction} request={request} open onOpenChange={close} onDone={onDone} />}
    </>
  )
}
