import axios, { type InternalAxiosRequestConfig } from 'axios'
import { BACKEND_1_URL } from '../urls';
import {
  clearStoredAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  storeAuthTokens,
} from './AuthStore'
import { getJwtRol } from '../services/jwtRolService'

const API_BASE_URL = BACKEND_1_URL;

type TokenRefreshResponse = {
  access?: string
  refresh?: string
}

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshPromise: Promise<string | null> | null = null
let requestInterceptorId: number | null = null
let responseInterceptorId: number | null = null

async function refreshAccessToken() {
  const refreshToken = getStoredRefreshToken()

  if (!refreshToken) {
    return null
  }

  const { data } = await axios.post<TokenRefreshResponse>(
    `${API_BASE_URL}/usuarios/auth/token/refresh/`,
    { refresh: refreshToken },
    {
      headers: {
        'Content-Type': 'application/json',
      },
    },
  )

  if (!data.access) {
    return null
  }

  const roleAwareAccessToken = await getJwtRol(data.access)

  storeAuthTokens(roleAwareAccessToken, data.refresh ?? refreshToken)
  return roleAwareAccessToken
}

export function setupAuthInterceptors(onUnauthorized: () => void) {
  if (requestInterceptorId !== null) {
    apiClient.interceptors.request.eject(requestInterceptorId)
  }

  if (responseInterceptorId !== null) {
    apiClient.interceptors.response.eject(responseInterceptorId)
  }

  requestInterceptorId = apiClient.interceptors.request.use((config) => {
    const accessToken = getStoredAccessToken()

    if (accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }

    return config
  })

  responseInterceptorId = apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (!axios.isAxiosError(error)) {
        return Promise.reject(error)
      }

      const originalRequest = error.config as RetryableRequestConfig | undefined
      const status = error.response?.status
      const requestUrl = originalRequest?.url ?? ''
      const isAuthEndpoint =
        requestUrl.includes('/usuarios/auth/login/') ||
        requestUrl.includes('/usuarios/auth/token/refresh/') ||
        requestUrl.includes('/usuarios/auth/logout/')

      if (!originalRequest || status !== 401 || originalRequest._retry || isAuthEndpoint) {
        return Promise.reject(error)
      }

      originalRequest._retry = true

      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null
          })
        }

        const newAccessToken = await refreshPromise

        if (!newAccessToken) {
          clearStoredAuthTokens()
          onUnauthorized()
          return Promise.reject(error)
        }

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return apiClient(originalRequest)
      } catch {
        clearStoredAuthTokens()
        onUnauthorized()
        return Promise.reject(error)
      }
    },
  )

  return () => {
    if (requestInterceptorId !== null) {
      apiClient.interceptors.request.eject(requestInterceptorId)
      requestInterceptorId = null
    }

    if (responseInterceptorId !== null) {
      apiClient.interceptors.response.eject(responseInterceptorId)
      responseInterceptorId = null
    }
  }
}
