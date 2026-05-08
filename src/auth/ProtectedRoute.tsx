import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import type { ReactNode } from 'react'
import { getStoredAccessToken } from './AuthStore'

type ProtectedRouteProps = {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const hasValidAccessToken = Boolean(getStoredAccessToken())

  if (!isAuthenticated || !hasValidAccessToken) {
    return <Navigate replace state={{ from: location }} to="/gestion/login" />
  }

  return <>{children}</>
}
