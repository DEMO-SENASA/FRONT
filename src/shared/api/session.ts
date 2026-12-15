import { useSyncExternalStore } from "react"

export type SessionKind = "user" | "guest"

export interface SessionState {
  kind: SessionKind | null
  /** Vencimiento de la sesión (ms desde epoch) según el servidor. */
  expiresAt: number | null
  /** Tipo de sesión que el servidor dio por vencida/revocada (se limpia al volver a ingresar). */
  expired: SessionKind | null
}

const EMPTY: SessionState = { kind: null, expiresAt: null, expired: null }
let state: SessionState = EMPTY
const listeners = new Set<() => void>()

function set(next: SessionState) {
  if (next.kind === state.kind && next.expiresAt === state.expiresAt && next.expired === state.expired) return
  state = next
  listeners.forEach((listener) => listener())
}

export const getSession = () => state

export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSession = () => useSyncExternalStore(subscribeSession, getSession, getSession)

/** Actualiza el vencimiento con las cabeceras `X-Session-*` de una respuesta autenticada. */
export function updateFromHeaders(headers: Headers) {
  const raw = headers.get("X-Session-Expires-At")
  const kind = headers.get("X-Session-Kind")
  if (!raw || (kind !== "user" && kind !== "guest")) return
  const expiresAt = Date.parse(raw)
  if (Number.isNaN(expiresAt)) return
  set({ kind, expiresAt, expired: null })
}

/** Marca la sesión como vencida: el vigilante limpia la caché y redirige. */
export function markExpired(kind: SessionKind) {
  set({ kind: null, expiresAt: null, expired: kind })
}

export const clearExpired = () => set({ ...state, expired: null })
export const clearSession = () => set(EMPTY)
