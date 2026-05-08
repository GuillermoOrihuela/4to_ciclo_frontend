import { Link, useLocation } from 'react-router-dom'
import './style.css/AdminSupportPage.css'

const DEFAULT_MAX_LOGIN_ATTEMPTS = 12

type SupportLocationState = {
  username?: string
  message?: string
  attempts?: number
  maxAttempts?: number
}

export function AdminSupportPage() {
  const location = useLocation()
  const state = (location.state as SupportLocationState | null) ?? null
  const username = state?.username?.trim() || ''
  const message = state?.message?.trim() || 'Tu usuario esta inactivo. Contacta al equipo de soporte para reactivarlo.'
  const maxAttempts =
    typeof state?.maxAttempts === 'number' && Number.isFinite(state.maxAttempts)
      ? state.maxAttempts
      : DEFAULT_MAX_LOGIN_ATTEMPTS
  const attempts = typeof state?.attempts === 'number' && Number.isFinite(state.attempts) ? state.attempts : null

  return (
    <div className="login-page">
      <article className="login-card" aria-live="polite">
        <p className="kicker">Soporte de acceso</p>
        <h1>Usuario bloqueado o inactivo</h1>
        <p className="login-note">
          {username ? `Usuario: ${username}. ` : ''}
          {message}
        </p>

        <p className="login-note">
          Si alcanzaste el limite de {maxAttempts} intentos fallidos, solicita recuperacion de acceso al administrador
          del sistema.
        </p>

        {attempts !== null && (
          <p className="login-note">Intentos registrados: {attempts}/{maxAttempts}.</p>
        )}

        <div className="admin-support-links">
          <Link className="admin-header__logout" to="/servicios">
            Ir a soporte
          </Link>
          <Link className="admin-header__logout" to="/gestion/login">
            Volver a login
          </Link>
        </div>
      </article>
    </div>
  )
}
