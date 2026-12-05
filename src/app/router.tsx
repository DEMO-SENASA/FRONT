import { createBrowserRouter, type RouteObject } from "react-router"
import { PublicLayout } from "@/app/layouts/public-layout"
import { AppLayout } from "@/app/layouts/app-layout"
import { AdminLayout } from "@/app/layouts/admin-layout"
import { HomePage } from "@/pages/home-page"
import { LookupPage } from "@/pages/lookup-page"
import { LoginPage } from "@/pages/login-page"
import { MyRequestsPage } from "@/pages/my-requests-page"
import { NewRequestPage } from "@/pages/new-request-page"
import { AdminPlaceholderPage } from "@/pages/admin-placeholder-page"
import { NotFoundPage } from "@/pages/not-found-page"

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "consultar", element: <LookupPage /> },
      { path: "ingresar", element: <LoginPage /> },
    ],
  },
  {
    // TODO(Fase 2): guarda de autenticación para usuarios internos.
    path: "app",
    element: <AppLayout />,
    children: [
      { index: true, element: <MyRequestsPage /> },
      { path: "nueva", element: <NewRequestPage /> },
    ],
  },
  {
    // TODO(Fase 2): guarda de autenticación y de rol (REVISOR, APROBADOR, ADMIN).
    path: "gestion",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminPlaceholderPage title="Bandeja" /> },
      { path: "calendario", element: <AdminPlaceholderPage title="Calendario" /> },
      { path: "espacios", element: <AdminPlaceholderPage title="Espacios" /> },
      { path: "usuarios", element: <AdminPlaceholderPage title="Usuarios" /> },
      { path: "parametros", element: <AdminPlaceholderPage title="Parámetros" /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]

export const createAppRouter = () => createBrowserRouter(routes)
