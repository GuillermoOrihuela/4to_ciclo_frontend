import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { getFirstAllowedPath } from '../../auth/rolePermissions'

export function AdminAccessDeniedPage() {
  const location = useLocation()
  const { currentUser } = useAuth()
  const fallbackPath = getFirstAllowedPath(currentUser?.role)
  const sourcePath = typeof location.state?.from?.pathname === 'string' ? location.state.from.pathname : ''
  const detectedRole = currentUser?.role?.trim() || 'Sin rol reconocido en la sesion'
  const hasAllowedFallback = fallbackPath !== '/gestion/login'

  return (
    <section className="admin-page">
      <article className="admin-panel" style={{ maxWidth: 720, margin: '0 auto' }}>
        <h2>Acceso denegado</h2>
        <p>No tienes permisos para abrir esta página con el rol actual.</p>
        <p>Rol detectado: {detectedRole}</p>
        {sourcePath && <p>Ruta solicitada: {sourcePath}</p>}
        <div className="admin-actions-row">
          {hasAllowedFallback ? (
            <Link className="admin-primary-btn" to={fallbackPath}>
              Ir a una página permitida
            </Link>
          ) : null}
          <Link className="admin-header__logout" to="/gestion/login">
            Volver al login
          </Link>
        </div>
      </article>
    </section>
  )
}