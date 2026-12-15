import { createBrowserRouter, type RouteObject } from "react-router"
import { SessionRoot } from "@/app/session-root"
import { PublicLayout } from "@/app/layouts/public-layout"
import { AppLayout } from "@/app/layouts/app-layout"
import { AdminLayout } from "@/app/layouts/admin-layout"
import { HomePage } from "@/pages/home-page"
import { LookupPage } from "@/pages/lookup-page"
import { UsersPage } from "@/pages/users-page"
import { RequestPage } from "@/pages/request-page"
import { LoginPage } from "@/pages/login-page"
import { MyRequestsPage } from "@/pages/my-requests-page"
import { NewRequestPage } from "@/pages/new-request-page"
import { AuditPage, BlocksPage, CalendarPage, OrgUnitsPage, SettingsPage, SpacesPage } from "@/pages/management-pages"
import { RegisterPage } from "@/pages/register-page"
import { ActivatePage } from "@/pages/activate-page"
import { ForgotPasswordPage } from "@/pages/forgot-password-page"
import { ResetPasswordPage } from "@/pages/reset-password-page"
import { RequireAuth } from "@/features/auth/components/require-auth"
import { RequireRoles } from "@/features/auth/components/require-roles"
import { GuestCorrectionPage, GuestRequestPage, TrackingPage } from "@/pages/guest-request-pages"
import { InternalCorrectionPage, InternalRequestPage } from "@/pages/internal-request-pages"
import { StaffInboxPage, StaffRequestPage } from "@/pages/staff-pages"
import { NotFoundPage } from "@/pages/not-found-page"

export const routes: RouteObject[] = [
  {
    element: <SessionRoot />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: "solicitar", element: <RequestPage /> },
          { path: "consultar", element: <LookupPage /> },
          { path: "consultar/:code", element: <GuestRequestPage /> },
          { path: "consultar/:code/corregir", element: <GuestCorrectionPage /> },
          { path: "seguimiento/:code", element: <TrackingPage /> },
          { path: "ingresar", element: <LoginPage /> },
          { path: "registro", element: <RegisterPage /> },
          { path: "activar", element: <ActivatePage /> },
          { path: "recuperar", element: <ForgotPasswordPage /> },
          { path: "restablecer", element: <ResetPasswordPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: "app",
            element: <AppLayout />,
            children: [
              { index: true, element: <MyRequestsPage /> },
              { path: "nueva", element: <NewRequestPage /> },
              { path: "solicitudes/:id", element: <InternalRequestPage /> },
              { path: "solicitudes/:id/corregir", element: <InternalCorrectionPage /> },
            ],
          },
          {
            element: <RequireRoles roles={["REVISOR", "APROBADOR", "ADMIN"]} />,
            children: [
              {
                path: "gestion",
                element: <AdminLayout />,
                children: [
                  { index: true, element: <StaffInboxPage /> },
                  { path: "solicitudes/:id", element: <StaffRequestPage /> },
                  { path: "calendario", element: <CalendarPage /> },
                  {
                    element: <RequireRoles roles={["REVISOR", "ADMIN"]} />,
                    children: [{ path: "bloqueos", element: <BlocksPage /> }],
                  },
                  {
                    element: <RequireRoles roles={["ADMIN"]} />,
                    children: [
                      { path: "espacios", element: <SpacesPage /> },
                      { path: "usuarios", element: <UsersPage /> },
                      { path: "unidades", element: <OrgUnitsPage /> },
                      { path: "parametros", element: <SettingsPage /> },
                      { path: "auditoria", element: <AuditPage /> },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]

export const createAppRouter = () => createBrowserRouter(routes)
