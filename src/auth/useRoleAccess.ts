import { useMemo } from 'react'
import { useAuth } from './useAuth'
import {
  canAccessRoute,
  canEditProfileField,
  canViewHistoriaField,
  getRolePermissions,
  hasPermission,
  resolveUserRole,
  type AppActionKey,
  type AppRouteKey,
  type HistoriaFieldKey,
  type ProfileEditableField,
} from './rolePermissions'

export function useRoleAccess() {
  const { currentUser } = useAuth()
  const role = currentUser?.role ?? null

  return useMemo(
    () => ({
      role: resolveUserRole(role),
      permissions: getRolePermissions(role),
      canAccessRoute: (routeKey: AppRouteKey) => canAccessRoute(role, routeKey),
      can: (actionKey: AppActionKey) => hasPermission(role, actionKey),
      canEditProfileField: (field: ProfileEditableField) => canEditProfileField(role, field),
      canViewHistoriaField: (field: HistoriaFieldKey) => canViewHistoriaField(role, field),
    }),
    [role],
  )
}