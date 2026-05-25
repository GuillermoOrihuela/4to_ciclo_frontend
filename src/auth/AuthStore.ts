import { createContext } from 'react'

export const AUTH_ACCESS_TOKEN_KEY = 'reposo_admin_access_token'
export const AUTH_REFRESH_TOKEN_KEY = 'reposo_admin_refresh_token'
export const AUTH_CACHE_SCOPE_KEY = 'reposo_admin_cache_scope'
export const AUTH_USER_KEY = 'reposo_admin_user'

export type AuthUser = {
  id?: number
  usuarioId?: number
  username: string
  fullName?: string
  role?: string
}

export type LoginResult =
  | { success: true }
  | {
      success: false
      message: string
      status?: number
      reason?: 'invalid_credentials' | 'blocked_or_inactive' | 'unknown'
    }

type JwtPayload = {
  exp?: number
  user_id?: unknown
  usuario_id?: unknown
  id_usuario?: unknown
  personal_id?: unknown
  uid?: unknown
  id?: unknown
  sub?: unknown
  username?: unknown
  user_name?: unknown
  preferred_username?: unknown
  unique_name?: unknown
  email?: unknown
  nombre_usuario?: unknown
  full_name?: unknown
  name?: unknown
  nombre?: unknown
  rol?: unknown
  role?: unknown
  roles?: unknown
  authorities?: unknown
  cargo?: unknown
  perfil?: unknown
  tipo_usuario?: unknown
  user_role?: unknown
  rol_nombre?: unknown
}

export function getStoredAccessToken() {
  const accessToken = localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)

  if (!accessToken) {
    return null
  }

  if (isAccessTokenExpired(accessToken)) {
    clearStoredAuthTokens()
    return null
  }

  return accessToken
}

export function getStoredRefreshToken() {
  return localStorage.getItem(AUTH_REFRESH_TOKEN_KEY)
}

function normalizeCacheScope(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? trimmed : null
  }

  return null
}

function normalizeString(value: unknown) {
  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return null
  }

  const firstText = value.find((item) => typeof item === 'string' && item.trim())
  return normalizeString(firstText)
}

function extractRoleValue(value: unknown) {
  return normalizeString(value) || normalizeStringArray(value)
}

function extractRoleFromUnknown(value: unknown, depth = 0): string | null {
  if (depth > 4 || value == null) {
    return null
  }

  const directValue = extractRoleValue(value)
  if (directValue) {
    return directValue
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const nestedValue = extractRoleFromUnknown(item, depth + 1)
      if (nestedValue) {
        return nestedValue
      }
    }

    return null
  }

  if (typeof value !== 'object') {
    return null
  }

  for (const [key, nestedValue] of Object.entries(value as Record<string, unknown>)) {
    if (/(^|[._:/-])(role|rol|roles|authorities|authority|perfil|cargo|groups?)($|[._:/-])/i.test(key)) {
      const matchedValue = extractRoleFromUnknown(nestedValue, depth + 1)
      if (matchedValue) {
        return matchedValue
      }
    }
  }

  for (const nestedValue of Object.values(value as Record<string, unknown>)) {
    const matchedValue = extractRoleFromUnknown(nestedValue, depth + 1)
    if (matchedValue) {
      return matchedValue
    }
  }

  return null
}

function normalizeNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string') {
    const numeric = Number(value)
    if (Number.isFinite(numeric)) {
      return numeric
    }
  }

  return undefined
}

function decodeBase64Url(input: string) {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  return atob(padded)
}

function getJwtPayload(accessToken: string): JwtPayload | null {
  try {
    const [, payload] = accessToken.split('.')
    if (!payload) {
      return null
    }

    return JSON.parse(decodeBase64Url(payload)) as JwtPayload
  } catch {
    return null
  }
}

export function isAccessTokenExpired(accessToken: string) {
  const payload = getJwtPayload(accessToken)

  if (!payload) {
    return true
  }

  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return false
  }

  const nowInSeconds = Math.floor(Date.now() / 1000)
  return payload.exp <= nowInSeconds
}

function getCacheScopeFromAccessToken(accessToken: string) {
  const parsed = getJwtPayload(accessToken)
  if (!parsed) {
    return null
  }

  return (
    normalizeCacheScope(parsed.user_id) ||
    normalizeCacheScope(parsed.id_usuario) ||
    normalizeCacheScope(parsed.usuario_id) ||
    normalizeCacheScope(parsed.personal_id) ||
    normalizeCacheScope(parsed.id) ||
    normalizeCacheScope(parsed.uid) ||
    normalizeCacheScope(parsed.sub) ||
    normalizeCacheScope(parsed.username)
  )
}

function getAuthUserFromAccessToken(accessToken: string): AuthUser | null {
  const parsed = getJwtPayload(accessToken)
  if (!parsed) {
    return null
  }

  const username =
    normalizeString(parsed.username) ||
    normalizeString(parsed.user_name) ||
    normalizeString(parsed.preferred_username) ||
    normalizeString(parsed.unique_name) ||
    normalizeString(parsed.email) ||
    normalizeString(parsed.nombre_usuario) ||
    normalizeString(parsed.sub)

  if (!username) {
    return null
  }

  const fullName =
    normalizeString(parsed.nombre_usuario) ||
    normalizeString(parsed.full_name) ||
    normalizeString(parsed.name) ||
    normalizeString(parsed.nombre)

  const role =
    extractRoleValue(parsed.rol) ||
    extractRoleValue(parsed.role) ||
    extractRoleValue(parsed.roles) ||
    extractRoleValue(parsed.authorities) ||
    extractRoleValue(parsed.cargo) ||
    extractRoleValue(parsed.perfil) ||
    extractRoleValue(parsed.tipo_usuario) ||
    extractRoleValue(parsed.user_role) ||
    extractRoleValue(parsed.rol_nombre) ||
    extractRoleFromUnknown(parsed)

  return {
    username,
    id: normalizeNumber(parsed.user_id) ?? normalizeNumber(parsed.id),
    usuarioId: normalizeNumber(parsed.usuario_id),
    fullName: fullName ?? undefined,
    role: role ?? undefined,
  }
}

function parseStoredAuthUser(raw: string | null): AuthUser | null {
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AuthUser>
    const username = normalizeString(parsed.username)

    if (!username) {
      return null
    }

    return {
      username,
      id: normalizeNumber(parsed.id),
      usuarioId: normalizeNumber(parsed.usuarioId),
      fullName: normalizeString(parsed.fullName) ?? undefined,
      role: normalizeString(parsed.role) ?? undefined,
    }
  } catch {
    return null
  }
}

export function storeAuthUser(user: AuthUser | null) {
  if (!user) {
    localStorage.removeItem(AUTH_USER_KEY)
    return
  }

  localStorage.setItem(
    AUTH_USER_KEY,
    JSON.stringify({
      username: user.username,
      id: user.id,
      usuarioId: user.usuarioId,
      fullName: user.fullName,
      role: user.role,
    } satisfies AuthUser),
  )
}

export function getStoredAuthUser(): AuthUser | null {
  const stored = parseStoredAuthUser(localStorage.getItem(AUTH_USER_KEY))
  const accessToken = getStoredAccessToken()

  if (!accessToken) {
    return stored
  }

  const tokenUser = getAuthUserFromAccessToken(accessToken)

  if (stored) {
    if (tokenUser && (!stored.role || !stored.fullName || !stored.id || !stored.usuarioId)) {
      const mergedUser: AuthUser = {
        username: stored.username || tokenUser.username,
        id: stored.id ?? tokenUser.id,
        usuarioId: stored.usuarioId ?? tokenUser.usuarioId,
        fullName: stored.fullName ?? tokenUser.fullName,
        role: stored.role ?? tokenUser.role,
      }

      storeAuthUser(mergedUser)
      return mergedUser
    }

    return stored
  }

  if (tokenUser) {
    storeAuthUser(tokenUser)
  }

  return tokenUser
}

export function getAuthCacheScope() {
  const storedScope = normalizeCacheScope(localStorage.getItem(AUTH_CACHE_SCOPE_KEY))
  if (storedScope) {
    return storedScope
  }

  const accessToken = getStoredAccessToken()
  if (!accessToken) {
    return 'anon'
  }

  const tokenScope = getCacheScopeFromAccessToken(accessToken)
  if (tokenScope) {
    localStorage.setItem(AUTH_CACHE_SCOPE_KEY, tokenScope)
    return tokenScope
  }

  return 'anon'
}

export function storeAuthTokens(
  accessToken: string,
  refreshToken: string,
  options?: {
    cacheScope?: string | number | null
    user?: {
      id?: number
      usuario_id?: number
      username?: string
      fullName?: string
      full_name?: string
      rol?: string
      role?: string
      roles?: string[]
      authorities?: string[]
      cargo?: string
      perfil?: string
      tipo_usuario?: string
      user_role?: string
      rol_nombre?: string
    } | null
  },
) {
  localStorage.setItem(AUTH_ACCESS_TOKEN_KEY, accessToken)
  localStorage.setItem(AUTH_REFRESH_TOKEN_KEY, refreshToken)

  const explicitScope = normalizeCacheScope(options?.cacheScope)
  const derivedScope = getCacheScopeFromAccessToken(accessToken)
  const cacheScope = explicitScope || derivedScope

  if (cacheScope) {
    localStorage.setItem(AUTH_CACHE_SCOPE_KEY, cacheScope)
  }

  const tokenUser = getAuthUserFromAccessToken(accessToken)
  const explicitUsername = normalizeString(options?.user?.username)

  if (explicitUsername) {
    storeAuthUser({
      username: explicitUsername,
      id: options?.user?.id ?? tokenUser?.id,
      usuarioId: options?.user?.usuario_id ?? tokenUser?.usuarioId,
      fullName:
        normalizeString(options?.user?.fullName) ||
        normalizeString(options?.user?.full_name) ||
        tokenUser?.fullName ||
        undefined,
      role:
        extractRoleValue(options?.user?.rol) ||
        extractRoleValue(options?.user?.role) ||
        extractRoleValue(options?.user?.roles) ||
        extractRoleValue(options?.user?.authorities) ||
        extractRoleValue(options?.user?.cargo) ||
        extractRoleValue(options?.user?.perfil) ||
        extractRoleValue(options?.user?.tipo_usuario) ||
        extractRoleValue(options?.user?.user_role) ||
        extractRoleValue(options?.user?.rol_nombre) ||
        tokenUser?.role ||
        undefined,
    })
    return
  }

  if (tokenUser) {
    storeAuthUser(tokenUser)
  }
}

export function clearStoredAuthTokens() {
  localStorage.removeItem(AUTH_ACCESS_TOKEN_KEY)
  localStorage.removeItem(AUTH_REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_CACHE_SCOPE_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export type AuthContextType = {
  isAuthenticated: boolean
  isAuthorizing: boolean
  currentUser: AuthUser | null
  login: (username: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | null>(null)
