import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import type { ReactNode } from 'react'
import { getStoredAccessToken } from './AuthStore'
import { canAccessRoute, type AppRouteKey } from './rolePermissions'

type ProtectedRouteProps = {
  children: ReactNode
  routeKey?: AppRouteKey
}

export function ProtectedRoute({ children, routeKey }: ProtectedRouteProps) {
  const { currentUser, isAuthenticated, isAuthorizing } = useAuth()
  const location = useLocation()
  const hasValidAccessToken = Boolean(getStoredAccessToken())

  if (!isAuthenticated || !hasValidAccessToken) {
    return <Navigate replace state={{ from: location }} to="/gestion/login" />
  }

  if (isAuthorizing) {
    return <p>Cargando permisos...</p>
  }

  if (routeKey && !canAccessRoute(currentUser?.role, routeKey)) {
    return <Navigate replace state={{ from: location }} to="/gestion/acceso-denegado" />
  }

  return <>{children}</>
}
