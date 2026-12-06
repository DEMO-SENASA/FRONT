# Reserva de espacios SENASA — Frontend

Aplicación web para reservar auditorio, cocina, comedor, hospedaje (16 habitaciones) y estacionamiento. Los usuarios externos solicitan y consultan por código; el personal interno ingresa con cuenta institucional y roles (SOLICITANTE, REVISOR, APROBADOR, ADMIN).

## Requisitos

- Node.js 22 o superior (probado con 26) y npm.
- Backend en `http://localhost:8000` para el desarrollo (carpeta `../BACK`).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias |
| `npm run dev` | Servidor de desarrollo (Vite) |
| `npm run build` | Verifica tipos y genera `dist/` |
| `npm run preview` | Sirve el build local |
| `npm run lint` | Lint con oxlint |
| `npm run typecheck` | `tsc -b` (revisa `src/` y la configuración de Vite) |
| `npm test` | Pruebas con Vitest (jsdom) |
| `npm run gen:api` | Regenera `src/shared/api/schema.d.ts` desde el OpenAPI del BACK |

## Verificación visual

`scripts/visual-smoke.mjs` recorre el flujo de invitado e interno con Playwright y guarda capturas. Requiere el BACK con `ENVIRONMENT=local` y `npm run dev` (puerto 5174). Variables: `BACK_LOG` (log del BACK, para leer el código de verificación), `OUT_DIR` (carpeta de capturas), `BASE_URL`, `GUEST_EMAIL`, `STAFF_EMAIL` y `STAFF_PASSWORD`. Si faltan las dos últimas, se omite la parte interna.

```
BACK_LOG=../back.log OUT_DIR=/tmp/capturas STAFF_EMAIL=<correo> STAFF_PASSWORD=<clave> node scripts/visual-smoke.mjs
```

## Proxy a la API

En desarrollo, Vite redirige `/api` a `http://localhost:8000` (ver `vite.config.ts`). El cliente usa siempre la ruta relativa `/api` y envía cookies (`credentials: "include"`). No hay variables `VITE_*`.

## Despliegue en Vercel

- Build command: `npm run build`; output directory: `dist`; framework: Vite. No hay variables de entorno de build.
- `vercel.json` define el rewrite `/api/:path*` hacia el BACK (mismo origen, así las cookies httpOnly son de primera parte), el fallback SPA, la caché inmutable de `/assets/` y las cabeceras de seguridad (CSP estricta, HSTS, etc.).
- **Antes de desplegar**, reemplaza `https://RESERVAS-API.onrender.com` en `vercel.json` por la URL real del servicio en Render.
- La CSP permite `img-src https:` porque las fotos de espacios se indican por URL; las fuentes son locales (`@fontsource`). Si agregas otros orígenes (analítica, etc.), amplía la CSP.

## Estructura

```
src/
  app/        router.tsx, providers.tsx (QueryClient, Toaster) y layouts
  features/   una carpeta por funcionalidad: <feature>/{api,components,hooks,schemas}
  pages/      páginas de las rutas
  shared/
    api/        client.ts (apiFetch, ApiError) y types.ts
    components/ componentes comunes; ui/ contiene shadcn/ui
    lib/        utilidades
  test/       setup de Vitest y helpers
```

Rutas: público (`/`, `/consultar`, `/ingresar`), internos (`/app`, `/app/nueva`) y gestión (`/gestion/...`). Autenticación: `/ingresar`, `/registro`, `/activar`, `/recuperar` y `/restablecer`; `/app` exige sesión y `/gestion` exige rol REVISOR, APROBADOR o ADMIN (`/gestion/usuarios`, solo ADMIN). Código en `src/features/auth/`.

## Convenciones

- TypeScript estricto; alias `@/` apunta a `src/`.
- Estilos con Tailwind v4 y tokens de `src/index.css` (verde institucional, semánticos `success`, `warning`, `danger`, `info`). No se usan colores hex en componentes.
- Tipografía: Lexend (títulos) y Source Sans 3 (texto), autoalojadas con `@fontsource`.
- Componentes de UI con shadcn/ui en `src/shared/components/ui`; agrega nuevos con `npx shadcn@latest add <componente>`.
- Formularios con react-hook-form + zod; datos remotos con TanStack Query.
- Nombres de código en inglés; textos de UI en español.
- Los tipos de la API se generan desde OpenAPI en `src/shared/api/schema.d.ts` (no editar a mano); `src/shared/api/types.ts` exporta alias legibles. Tras cambiar la API, con el BACK levantado, ejecuta `npm run gen:api` (usa `OPENAPI_SOURCE=<ruta o URL>` para otra fuente). El script usa `npx` con TypeScript 5 porque `openapi-typescript` aún no es compatible con TypeScript 7.
