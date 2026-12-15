import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router"

/**
 * Lee un token de la URL una sola vez, lo guarda en estado y lo retira de la barra de direcciones
 * (conserva ruta y demás parámetros) para que no quede en el historial ni en capturas.
 * El valor se toma en el estado inicial, así sobrevive al doble montaje de StrictMode.
 */
export function useUrlToken(param: string): string | null {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const [token] = useState(() => new URLSearchParams(search).get(param))

  useEffect(() => {
    const params = new URLSearchParams(search)
    if (!params.has(param)) return
    params.delete(param)
    const rest = params.toString()
    navigate({ pathname, search: rest ? `?${rest}` : "", hash }, { replace: true })
  }, [param, pathname, search, hash, navigate])

  return token
}
