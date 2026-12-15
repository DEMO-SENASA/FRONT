import type { QueryClient } from "@tanstack/react-query"
import { GUEST_KEY, ME_KEY } from "./session-keys"

/**
 * Deja la caché sin datos de la sesión anterior. No usa `queryClient.clear()`: destruiría las Query a las
 * que siguen suscritos los componentes montados (p. ej. el menú de cuenta) y estos conservarían su último dato.
 * Las claves de sesión se ponen en `null` (los observers se actualizan) y el resto se elimina.
 */
export function resetSessionCache(queryClient: QueryClient) {
  queryClient.setQueryData(ME_KEY, null)
  queryClient.setQueryData(GUEST_KEY, null)
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== ME_KEY[0] && query.queryKey[0] !== GUEST_KEY[0],
  })
}
