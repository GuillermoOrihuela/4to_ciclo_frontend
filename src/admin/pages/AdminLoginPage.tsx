import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStoredAuthUser } from '../../auth/AuthStore'
import { getAllowedPath } from '../../auth/rolePermissions'
import { useAuth } from '../../auth/useAuth'

const MAX_LOGIN_ATTEMPTS = 12
const LOGIN_ATTEMPTS_STORAGE_KEY = 'reposo_admin_login_attempts_v1'

type LoginAttemptsByUser = Record<string, number>

function normalizeUsernameForCounter(username: string) {
  return username.trim().toLowerCase()
}

function readLoginAttemptsByUser(): LoginAttemptsByUser {
  try {
    const raw = localStorage.getItem(LOGIN_ATTEMPTS_STORAGE_KEY)

    if (!raw) {
      return {}
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>
    const normalized: LoginAttemptsByUser = {}

    for (const [key, value] of Object.entries(parsed)) {
      const counter = typeof value === 'number' ? value : Number(value)

      if (Number.isFinite(counter) && counter > 0) {
        normalized[key] = Math.floor(counter)
      }
    }

    return normalized
  } catch {
    return {}
  }
}

function writeLoginAttemptsByUser(counters: LoginAttemptsByUser) {
  try {
    localStorage.setItem(LOGIN_ATTEMPTS_STORAGE_KEY, JSON.stringify(counters))
  } catch {
    // Ignorar errores de almacenamiento para no bloquear login.
  }
}

function getStoredLoginAttempts(username: string) {
  const normalizedUsername = normalizeUsernameForCounter(username)

  if (!normalizedUsername) {
    return 0
  }

  const counters = readLoginAttemptsByUser()
  return counters[normalizedUsername] ?? 0
}

function setStoredLoginAttempts(username: string, attempts: number) {
  const normalizedUsername = normalizeUsernameForCounter(username)

  if (!normalizedUsername) {
    return
  }

  const counters = readLoginAttemptsByUser()

  if (attempts <= 0) {
    delete counters[normalizedUsername]
  } else {
    counters[normalizedUsername] = attempts
  }

  writeLoginAttemptsByUser(counters)
}

export function AdminLoginPage() {
  const navigate = useNavigate()
  const { currentUser, login, isAuthenticated, isAuthorizing } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    setFailedAttempts(getStoredLoginAttempts(username))
  }, [username])

  useEffect(() => {
    if (isAuthenticated && !isAuthorizing) {
      const storedUser = getStoredAuthUser()
      const nextPath = getAllowedPath(currentUser?.role ?? storedUser?.role, null)

      navigate(nextPath === '/gestion/login' ? '/gestion/acceso-denegado' : nextPath, { replace: true })
    }
  }, [currentUser?.role, isAuthenticated, isAuthorizing, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    const trimmedUsername = username.trim()

    const result = await login(trimmedUsername, password)
    setIsLoading(false)

    if (!result.success) {
      if (result.reason === 'blocked_or_inactive') {
        setStoredLoginAttempts(trimmedUsername, MAX_LOGIN_ATTEMPTS)
        setFailedAttempts(MAX_LOGIN_ATTEMPTS)

        navigate('/gestion/soporte', {
          replace: true,
          state: {
            username: trimmedUsername,
            message: result.message,
            attempts: MAX_LOGIN_ATTEMPTS,
            maxAttempts: MAX_LOGIN_ATTEMPTS,
          },
        })
        return
      }

      if (result.reason === 'invalid_credentials') {
        const nextAttempts = Math.min(getStoredLoginAttempts(trimmedUsername) + 1, MAX_LOGIN_ATTEMPTS)
        setStoredLoginAttempts(trimmedUsername, nextAttempts)
        setFailedAttempts(nextAttempts)

        setError(`${result.message} Intento ${nextAttempts} de ${MAX_LOGIN_ATTEMPTS}.`)
        return
      }

      setError(result.message)
      return
    }

    setStoredLoginAttempts(trimmedUsername, 0)
    setFailedAttempts(0)
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <p className="kicker">Sistema de gestion</p>
        <h1>Ingreso administrativo</h1>
        <p className="login-note">Ingresa con tu usuario y contrasena del sistema.</p>

        <label htmlFor="username">Usuario</label>
        <input
          id="username"
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Ingresa tu usuario"
          required
          type="text"
          value={username}
          disabled={isLoading}
        />

        <label htmlFor="password">Contrasena</label>
        <div className="login-password-field">
          <input
            id="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Ingresa tu contrasena"
            required
            type={showPassword ? 'text' : 'password'}
            value={password}
            disabled={isLoading}
          />
          <button
            aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            className="login-password-toggle"
            disabled={isLoading}
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? 'Ocultar' : 'Ver'}
          </button>
        </div>

        {error && <p className="login-error">{error}</p>}

        {failedAttempts > 0 && (
          <p className="login-note">Intentos fallidos recientes para este usuario: {failedAttempts}/{MAX_LOGIN_ATTEMPTS}</p>
        )}

        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Validando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}
