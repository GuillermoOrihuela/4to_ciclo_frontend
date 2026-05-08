import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import {
  AuthContext,
  clearStoredAuthTokens,
  getStoredAccessToken,
  getStoredAuthUser,
  getStoredRefreshToken,
  storeAuthUser,
  storeAuthTokens,
  type AuthContextType,
  type AuthUser,
  type LoginResult,
} from './AuthStore'
import { apiClient, setupAuthInterceptors } from './httpClient'

type LoginApiResponse = {
  access?: string
  refresh?: string
  user?: {
    id?: number
    usuario_id?: number
    username?: string
  }
}

type ApiErrorResponse = {
  detail?: string
  non_field_errors?: string[]
}

type ProfileApiResponse = {
  id?: number
  id_persona?: number
  usuario?: string
  username?: string
  nombres?: string
  apellidos?: string
  rol?: string
}

function getLoginErrorMessage(responseBody: ApiErrorResponse | null | undefined, status?: number) {
  if (responseBody?.detail) {
    return responseBody.detail
  }

  if (responseBody?.non_field_errors?.length) {
    return responseBody.non_field_errors[0]
  }

  if (status === 401) {
    return 'Credenciales invalidas.'
  }

  if (status === 403) {
    return 'Usuario inactivo.'
  }

  if (status === 400) {
    return 'Username y password son obligatorios.'
  }

  return 'No se pudo iniciar sesion.'
}

type AuthProviderProps = {
  children: ReactNode
}

function buildAuthUserFromProfile(profile: ProfileApiResponse, fallback?: AuthUser | null): AuthUser | null {
  const username = profile.usuario?.trim() || profile.username?.trim() || fallback?.username

  if (!username) {
    return null
  }

  const fullName = `${profile.nombres ?? ''} ${profile.apellidos ?? ''}`.trim() || fallback?.fullName

  return {
    username,
    id: profile.id ?? fallback?.id,
    usuarioId: profile.id_persona ?? profile.id ?? fallback?.usuarioId,
    fullName: fullName || undefined,
    role: profile.rol?.trim() || fallback?.role,
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const navigate = useNavigate()
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getStoredAccessToken()))
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getStoredAuthUser())

  useLayoutEffect(() => {
    const teardownInterceptors = setupAuthInterceptors(() => {
      setIsAuthenticated(false)
      setCurrentUser(null)

      if (window.location.pathname !== '/gestion/login') {
        navigate('/gestion/login', { replace: true })
      }
    })

    return teardownInterceptors
  }, [navigate])

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    let cancelled = false

    const hydrateCurrentUser = async () => {
      try {
        const { data } = await apiClient.get<ProfileApiResponse>('/usuarios/usuario/mi_perfil/')
        const nextUser = buildAuthUserFromProfile(data, getStoredAuthUser())

        if (!nextUser || cancelled) {
          return
        }

        storeAuthUser(nextUser)
        setCurrentUser(nextUser)
      } catch {
        // Si falla, mantenemos el usuario actual en memoria/localStorage.
      }
    }

    if (!currentUser?.role || !currentUser?.fullName) {
      void hydrateCurrentUser()
    }

    return () => {
      cancelled = true
    }
  }, [currentUser?.fullName, currentUser?.role, isAuthenticated])

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated,
      currentUser,
      login: async (username: string, password: string): Promise<LoginResult> => {
        try {
          const { data } = await apiClient.post<LoginApiResponse>('/usuarios/auth/login/', {
            username,
            password,
          })

          if (!data.access || !data.refresh) {
            return {
              success: false,
              message: 'La respuesta del login no incluyo tokens validos.',
            }
          }

          const cacheScope = data.user?.usuario_id ?? data.user?.id ?? data.user?.username ?? username

          storeAuthTokens(data.access, data.refresh, {
            cacheScope,
            user: data.user ?? { username },
          })

          const baseUser = getStoredAuthUser()
          setCurrentUser(baseUser)

          try {
            const { data: profileData } = await apiClient.get<ProfileApiResponse>('/usuarios/usuario/mi_perfil/')
            const userWithProfile = buildAuthUserFromProfile(profileData, baseUser)

            if (userWithProfile) {
              storeAuthUser(userWithProfile)
              setCurrentUser(userWithProfile)
            }
          } catch {
            // Si no se puede traer el perfil, seguimos con los datos basicos de login.
          }

          setIsAuthenticated(true)

          return { success: true }
        } catch (error) {
          if (axios.isAxiosError<ApiErrorResponse>(error)) {
            const status = error.response?.status

            return {
              success: false,
              message: getLoginErrorMessage(error.response?.data, error.response?.status),
              status,
              reason:
                status === 401
                  ? 'invalid_credentials'
                  : status === 403
                    ? 'blocked_or_inactive'
                    : 'unknown',
            }
          }

          return {
            success: false,
            message: 'No se pudo conectar con el servidor de autenticacion.',
            reason: 'unknown',
          }
        }
      },
      logout: async () => {
        const accessToken = getStoredAccessToken()
        const refreshToken = getStoredRefreshToken()

        try {
          if (accessToken && refreshToken) {
            await apiClient.post(
              '/usuarios/auth/logout/',
              { refresh: refreshToken },
            )
          }
        } finally {
          clearStoredAuthTokens()
          setCurrentUser(null)
          setIsAuthenticated(false)
        }
      },
    }),
    [currentUser, isAuthenticated],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
