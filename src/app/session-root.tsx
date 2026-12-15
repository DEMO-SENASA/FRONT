import { Outlet } from "react-router"
import { SessionTimeoutWatcher } from "@/features/auth/components/session-timeout-watcher"

/** Raíz de rutas: monta el vigilante de sesión una sola vez dentro del router. */
export function SessionRoot() {
  return (
    <>
      <SessionTimeoutWatcher />
      <Outlet />
    </>
  )
}
