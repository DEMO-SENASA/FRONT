/** Claves de caché de la sesión (interna e invitado). Viven aquí para evitar imports circulares entre features. */
export const ME_KEY = ["auth", "me"] as const
export const GUEST_KEY = ["guest", "me"] as const
