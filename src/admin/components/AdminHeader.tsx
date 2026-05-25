import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'

type AdminHeaderProps = {
  onToggleSidebar: () => void
}

const titleMap: Record<string, string> = {
  '/gestion/dashboard': 'Dashboard',
  '/gestion/residentes': 'Residentes',
  '/gestion/actividades': 'Actividades',
  '/gestion/recetas': 'Recetas',
  '/gestion/medicaciones': 'Medicaciones',
  '/gestion/administraciones': 'Administraciones',
  '/gestion/reportes': 'Reportes',
}

export function AdminHeader({ onToggleSidebar }: AdminHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()

  const pageTitle = titleMap[location.pathname] ?? 'Panel de gestion'

  return (
    <header className="admin-header">
      <div className="admin-header__left">
        <button
          aria-label="Abrir menu"
          className="admin-header__menu-button"
          onClick={onToggleSidebar}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
        <h1>{pageTitle}</h1>
      </div>

      <button
        className="admin-header__logout"
        onClick={() => {
          void logout().finally(() => {
            navigate('/gestion/login')
          })
        }}
        type="button"
      >
        Cerrar sesion
      </button>
    </header>
  )
}
