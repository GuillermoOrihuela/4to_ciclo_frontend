import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute.tsx'

const AdminLayout = lazy(() =>
  import('./admin/layout/AdminLayout.tsx').then((module) => ({ default: module.AdminLayout })),
)
const AdminActivitiesPage = lazy(() =>
  import('./admin/pages/AdminActivitiesPage.tsx').then((module) => ({ default: module.AdminActivitiesPage })),
)
const AdminDashboardPage = lazy(() =>
  import('./admin/pages/AdminDashboardPage.tsx').then((module) => ({ default: module.AdminDashboardPage })),
)
const AdminHorariosPage = lazy(() =>
  import('./admin/pages/AdminHorariosPage.tsx').then((module) => ({ default: module.AdminHorariosPage })),
)
const AdminHistoriasClinicasPage = lazy(() => import('./admin/pages/AdminHistoriasClinicasPage'))

const AdminLoginPage = lazy(() =>
  import('./admin/pages/AdminLoginPage.tsx').then((module) => ({ default: module.AdminLoginPage })),
)
const AdminEventosPage = lazy(() => import('./admin/pages/AdminEventosPage'))
const AdminResidentsPage = lazy(() =>
  import('./admin/pages/AdminResidentsPage.tsx').then((module) => ({ default: module.AdminResidentsPage })),
)
const AdminSupportPage = lazy(() =>
  import('./admin/pages/AdminSupportPage.tsx').then((module) => ({ default: module.AdminSupportPage })),
)
const AdminTurnosPage = lazy(() =>
  import('./admin/pages/AdminTurnosPage.tsx').then((module) => ({ default: module.AdminTurnosPage })),
)
const AdminPacientesPage = lazy(() => import('./admin/pages/AdminPacientesPage'))
const AdminFamiliaresPage = lazy(() => import('./admin/pages/AdminFamiliaresPage'))
const AdminRecetasPage = lazy(() =>
  import('./admin/pages/AdminRecetasPage.tsx').then((module) => ({ default: module.AdminRecetasPage })),
)
const AdminMedicacionesPage = lazy(() =>
  import('./admin/pages/AdminMedicacionesPage.tsx').then((module) => ({ default: module.AdminMedicacionesPage })),
)
const AdminAdministracionesPage = lazy(() =>
  import('./admin/pages/AdminAdministracionesPage.tsx').then((module) => ({ default: module.AdminAdministracionesPage })),
)
const PublicLayout = lazy(() =>
  import('./public/layout/PublicLayout.tsx').then((module) => ({ default: module.PublicLayout })),
)
const BlogPage = lazy(() =>
  import('./public/pages/BlogPage.tsx').then((module) => ({ default: module.BlogPage })),
)
const GalleryPage = lazy(() =>
  import('./public/pages/GalleryPage.tsx').then((module) => ({ default: module.GalleryPage })),
)
const HomePage = lazy(() =>
  import('./public/pages/HomePage.tsx').then((module) => ({ default: module.HomePage })),
)
const ServicesPage = lazy(() =>
  import('./public/pages/ServicesPage.tsx').then((module) => ({ default: module.ServicesPage })),
)

function RouteFallback() {
  return <p>Cargando...</p>
}

function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicLayout />} path="/">
          <Route element={<HomePage />} index />
          <Route element={<ServicesPage />} path="servicios" />
          <Route element={<GalleryPage />} path="galerias" />
          <Route element={<BlogPage />} path="blog" />
        </Route>

        <Route element={<AdminLoginPage />} path="/gestion/login" />
        <Route element={<AdminSupportPage />} path="/gestion/soporte" />

        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
          path="/gestion"
        >
          <Route element={<Navigate replace to="dashboard" />} index />
          <Route element={<AdminDashboardPage />} path="dashboard" />
          <Route element={<AdminResidentsPage />} path="residentes" />
          <Route element={<AdminActivitiesPage />} path="actividades" />
          <Route element={<AdminTurnosPage />} path="turnos" />
          <Route element={<AdminHorariosPage />} path="horarios" />
          <Route element={<AdminHistoriasClinicasPage />} path="historias-clinicas" />
          <Route element={<AdminEventosPage />} path="eventos" />
          <Route element={<AdminPacientesPage />} path="pacientes" />
          <Route element={<AdminFamiliaresPage />} path="familiares" />
          <Route element={<AdminRecetasPage />} path="recetas" />
          <Route element={<AdminMedicacionesPage />} path="medicaciones" />
          <Route element={<AdminAdministracionesPage />} path="administraciones" />
        </Route>

        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </Suspense>
  )
}

export default App
