import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router"
import { fetchGuestMe } from "@/features/guest/api"
import { useGuestLogout } from "@/features/guest/hooks"
import { resetSessionCache } from "@/shared/api/reset-session-cache"
import { getSession, markExpired, useSession, type SessionKind } from "@/shared/api/session"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { fetchMe } from "../api"
import { useLogout } from "../hooks"

/** Aviso previo al vencimiento. */
export const WARN_MS = 2 * 60_000
// setTimeout no admite más de 2^31 ms; se usa un tope menor y se recalcula.
const MAX_DELAY = 2 ** 30

const probe = (kind: SessionKind) => (kind === "guest" ? fetchGuestMe({ renew: false }) : fetchMe({ renew: false }))
const renew = (kind: SessionKind) => (kind === "guest" ? fetchGuestMe() : fetchMe())

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const mm = String(Math.floor(total / 60)).padStart(2, "0")
  const ss = String(total % 60).padStart(2, "0")
  return `${mm}:${ss}`
}

/** Vigila el vencimiento de la sesión: avisa 2 min antes y redirige al vencer. Va una sola vez, dentro del router. */
export function SessionTimeoutWatcher() {
  const session = useSession()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const userLogout = useLogout()
  const guestLogout = useGuestLogout()
  const [warning, setWarning] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [tick, setTick] = useState(0)
  const handled = useRef(false)
  const here = useRef(location)
  useEffect(() => {
    here.current = location
  }, [location])

  // Al volver a la pestaña los temporizadores pudieron atrasarse: se recalcula todo.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setTick((t) => t + 1)
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])

  const { kind, expiresAt } = session
  useEffect(() => {
    if (kind === null || expiresAt === null) return
    const remaining = expiresAt - Date.now()
    if (remaining <= 0) {
      markExpired(kind)
      return
    }
    let cancelled = false
    const check = async () => {
      // Confirma con el servidor (sin renovar) por si otra pestaña ya renovó.
      try {
        await probe(kind)
      } catch {
        /* un 401 ya marca la sesión como vencida */
      }
      if (cancelled) return
      const current = getSession()
      if (current.expiresAt === null || current.expiresAt - Date.now() > WARN_MS) return
      setNow(Date.now())
      setWarning(true)
    }
    const warnTimer = setTimeout(
      () => (Date.now() >= expiresAt - WARN_MS ? void check() : setTick((t) => t + 1)),
      Math.min(Math.max(0, remaining - WARN_MS), MAX_DELAY),
    )
    const expiryTimer = setTimeout(
      () => (Date.now() >= expiresAt ? markExpired(kind) : setTick((t) => t + 1)),
      Math.min(remaining, MAX_DELAY),
    )
    return () => {
      cancelled = true
      clearTimeout(warnTimer)
      clearTimeout(expiryTimer)
    }
  }, [kind, expiresAt, tick])

  // Cuenta regresiva mientras el diálogo está abierto.
  useEffect(() => {
    if (!warning) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [warning])

  // Sesión vencida: limpia la caché y lleva a la pantalla de ingreso correspondiente.
  const expired = session.expired
  useEffect(() => {
    if (!expired) {
      handled.current = false
      return
    }
    if (handled.current) return
    handled.current = true
    setWarning(false)
    resetSessionCache(queryClient)
    if (expired === "guest") {
      void navigate("/consultar?motivo=expirada", { replace: true })
      return
    }
    const { pathname, search } = here.current
    const next = pathname === "/" || pathname.startsWith("/ingresar") ? "" : `&next=${encodeURIComponent(pathname + search)}`
    void navigate(`/ingresar?motivo=expirada${next}`, { replace: true })
  }, [expired, navigate, queryClient])

  // Si otra pestaña renovó mientras el diálogo estaba abierto, vuelve a quedar fuera de la ventana de aviso.
  const open = warning && kind !== null && expiresAt !== null && expiresAt - now <= WARN_MS
  const remainingMs = expiresAt === null ? 0 : expiresAt - now

  const keepAlive = () => {
    if (kind === null) return
    // La respuesta trae el nuevo vencimiento; el efecto de arriba cierra el diálogo.
    renew(kind)
      .then(() => setWarning(false))
      .catch(() => undefined)
  }
  const logout = () => {
    setWarning(false)
    if (kind === "guest") guestLogout.mutate()
    else userLogout.mutate()
  }

  return (
    <Dialog open={open}>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Tu sesión está por vencer</DialogTitle>
          <DialogDescription>
            Por seguridad, tu sesión se cerrará en{" "}
            <strong role="timer" className="font-semibold tabular-nums text-foreground">
              {formatRemaining(remainingMs)}
            </strong>{" "}
            si no continúas.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={logout}>
            Cerrar sesión
          </Button>
          <Button type="button" onClick={keepAlive} autoFocus>
            Seguir conectado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
