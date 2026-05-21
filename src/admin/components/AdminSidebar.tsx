import { useState } from 'react'
import axios from 'axios'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { changePassword } from '../../services/authService'

type ChangePasswordField = 'current_password' | 'new_password' | 'confirm_new_password'

type ChangePasswordFormState = Record<ChangePasswordField, string>

type ChangePasswordErrorResponse = {
  detail?: string
  non_field_errors?: string[]
  current_password?: string[]
  new_password?: string[]
  confirm_new_password?: string[]
}

const INITIAL_CHANGE_PASSWORD_FORM: ChangePasswordFormState = {
  current_password: '',
  new_password: '',
  confirm_new_password: '',
}

type AdminSidebarProps = {
  isOpen: boolean
  onClose: () => void
}

export function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const location = useLocation()
  const { currentUser } = useAuth()

  const displayName = currentUser?.fullName || currentUser?.username || 'Serena Admin'
  const roleLabel = currentUser?.role || 'Sin rol'
  const isPersonalRoute =
    location.pathname.startsWith('/gestion/residentes') ||
    location.pathname.startsWith('/gestion/turnos') ||
    location.pathname.startsWith('/gestion/horarios') ||
    location.pathname.startsWith('/gestion/actividades')
  const isHistorialRoute =
    location.pathname.startsWith('/gestion/historias-clinicas') ||
    location.pathname.startsWith('/gestion/eventos')
  const isMedicacionRoute =
    location.pathname.startsWith('/gestion/recetas') ||
    location.pathname.startsWith('/gestion/medicaciones') ||
    location.pathname.startsWith('/gestion/administraciones')
  const [isPersonalOpen, setIsPersonalOpen] = useState(isPersonalRoute)
  const isPersonalExpanded = isPersonalRoute || isPersonalOpen
  const [isHistorialOpen, setIsHistorialOpen] = useState(isHistorialRoute)
  const isHistorialExpanded = isHistorialRoute || isHistorialOpen
  const [isIdentidadOpen, setIsIdentidadOpen] = useState(false)
  const [isMedicacionOpen, setIsMedicacionOpen] = useState(isMedicacionRoute)
  const isMedicacionExpanded = isMedicacionRoute || isMedicacionOpen
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false)
  const [passwordForm, setPasswordForm] = useState<ChangePasswordFormState>(INITIAL_CHANGE_PASSWORD_FORM)
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<Partial<Record<ChangePasswordField, string>>>({})
  const [passwordGeneralError, setPasswordGeneralError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [isPasswordSaving, setIsPasswordSaving] = useState(false)

  const togglePasswordForm = () => {
    setIsPasswordFormOpen((value) => !value)
    setPasswordFieldErrors({})
    setPasswordGeneralError('')
  }

  const updatePasswordField = (field: ChangePasswordField, value: string) => {
    setPasswordForm((current) => ({
      ...current,
      [field]: value,
    }))

    setPasswordFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }))
  }

  const handleChangePassword = async () => {
    const nextFieldErrors: Partial<Record<ChangePasswordField, string>> = {}

    if (!passwordForm.current_password.trim()) {
      nextFieldErrors.current_password = 'Ingresa tu password actual.'
    }

    if (!passwordForm.new_password.trim()) {
      nextFieldErrors.new_password = 'Ingresa una nueva password.'
    }

    if (!passwordForm.confirm_new_password.trim()) {
      nextFieldErrors.confirm_new_password = 'Confirma la nueva password.'
    }

    if (
      passwordForm.new_password.trim() &&
      passwordForm.confirm_new_password.trim() &&
      passwordForm.new_password !== passwordForm.confirm_new_password
    ) {
      nextFieldErrors.confirm_new_password = 'La confirmacion de password no coincide.'
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setPasswordFieldErrors(nextFieldErrors)
      setPasswordGeneralError('')
      return
    }

    setIsPasswordSaving(true)
    setPasswordFieldErrors({})
    setPasswordGeneralError('')
    setPasswordSuccess('')

    try {
      const message = await changePassword(passwordForm)
      setPasswordSuccess(message)
      setPasswordForm(INITIAL_CHANGE_PASSWORD_FORM)
      setIsPasswordFormOpen(false)
    } catch (error) {
      if (axios.isAxiosError<ChangePasswordErrorResponse>(error)) {
        const responseData = error.response?.data

        if (responseData) {
          const responseFieldErrors: Partial<Record<ChangePasswordField, string>> = {
            current_password: responseData.current_password?.[0],
            new_password: responseData.new_password?.[0],
            confirm_new_password: responseData.confirm_new_password?.[0],
          }

          setPasswordFieldErrors(responseFieldErrors)

          const detail = responseData.detail || responseData.non_field_errors?.[0]
          if (detail) {
            setPasswordGeneralError(detail)
            return
          }

          if (error.response?.status === 401) {
            setPasswordGeneralError('Tu sesion expiro. Inicia sesion nuevamente.')
            return
          }

          const firstFieldError =
            responseFieldErrors.current_password ||
            responseFieldErrors.new_password ||
            responseFieldErrors.confirm_new_password

          if (firstFieldError) {
            return
          }
        }
      }

      setPasswordGeneralError('No se pudo actualizar la password.')
    } finally {
      setIsPasswordSaving(false)
    }
  }

  return (
    <>
      <aside className={`admin-sidebar ${isOpen ? 'is-open' : ''}`}>
        <div className="admin-sidebar__brand">
          <h2>{displayName}</h2>
          <p>{currentUser ? roleLabel : 'Gestion integral'}</p>
        </div>

        <nav className="admin-sidebar__nav">
          <div className="admin-sidebar__nav-main">
            <NavLink onClick={onClose} to="/gestion/dashboard">
              Dashboard
            </NavLink>

            <div className={`admin-sidebar__group ${isPersonalExpanded ? 'is-open' : ''}`}>
              <button
                aria-expanded={isPersonalExpanded}
                className={isPersonalRoute ? 'admin-sidebar__group-toggle is-active' : 'admin-sidebar__group-toggle'}
                onClick={() => setIsPersonalOpen((value) => !value)}
                type="button"
              >
                <span>Personal</span>
                <span className="admin-sidebar__chevron" aria-hidden="true">
                  ▾
                </span>
              </button>

              <div className="admin-sidebar__group-items">
                <NavLink onClick={onClose} to="/gestion/residentes">
                  Usuarios
                </NavLink>
                <NavLink onClick={onClose} to="/gestion/turnos">
                  Turnos
                </NavLink>
                <NavLink onClick={onClose} to="/gestion/horarios">
                  Horarios
                </NavLink>
              </div>
            </div>

            <div className={`admin-sidebar__group ${isHistorialExpanded ? 'is-open' : ''}`}>
              <button
                aria-expanded={isHistorialExpanded}
                className={isHistorialRoute ? 'admin-sidebar__group-toggle is-active' : 'admin-sidebar__group-toggle'}
                onClick={() => setIsHistorialOpen((value) => !value)}
                type="button"
              >
                <span>Historial</span>
                <span className="admin-sidebar__chevron" aria-hidden="true">
                  ▾
                </span>
              </button>

              <div className="admin-sidebar__group-items">
                <NavLink onClick={onClose} to="/gestion/historias-clinicas">
                  Historias clinicas
                </NavLink>
                <NavLink onClick={onClose} to="/gestion/eventos">
                  Eventos e incidentes
                </NavLink>
              </div>
            </div>

            {/* Menú Identidad */}
            <div className={`admin-sidebar__group${isIdentidadOpen ? ' is-open' : ''}`}>
              <button
                aria-expanded={isIdentidadOpen}
                className={isIdentidadOpen ? 'admin-sidebar__group-toggle is-active' : 'admin-sidebar__group-toggle'}
                type="button"
                onClick={() => setIsIdentidadOpen((v) => !v)}
              >
                <span>Identidad</span>
                <span className="admin-sidebar__chevron" aria-hidden="true">▾</span>
              </button>
              {isIdentidadOpen && (
                <div className="admin-sidebar__group-items">
                  <NavLink onClick={onClose} to="/gestion/pacientes">
                    Pacientes
                  </NavLink>
                  <NavLink onClick={onClose} to="/gestion/familiares">
                    Familiares
                  </NavLink>
                </div>
              )}
            </div>

            <div className={`admin-sidebar__group ${isMedicacionExpanded ? 'is-open' : ''}`}>
              <button
                aria-expanded={isMedicacionExpanded}
                className={isMedicacionRoute ? 'admin-sidebar__group-toggle is-active' : 'admin-sidebar__group-toggle'}
                onClick={() => setIsMedicacionOpen((value) => !value)}
                type="button"
              >
                <span>Medicacion e inventario</span>
                <span className="admin-sidebar__chevron" aria-hidden="true">
                  ▾
                </span>
              </button>

              <div className="admin-sidebar__group-items">
                <NavLink onClick={onClose} to="/gestion/recetas">
                  Recetas
                </NavLink>
                <NavLink onClick={onClose} to="/gestion/medicaciones">
                  Medicaciones
                </NavLink>
                <NavLink onClick={onClose} to="/gestion/administraciones">
                  Administraciones
                </NavLink>
              </div>
            </div>
          </div>

          <div className="admin-sidebar__account">
            <button
              className="admin-sidebar__account-button"
              onClick={togglePasswordForm}
              type="button"
            >
              {isPasswordFormOpen ? 'Cancelar cambio de password' : 'Cambiar password'}
            </button>

            {passwordSuccess && <p className="admin-sidebar__success">{passwordSuccess}</p>}

            {isPasswordFormOpen && (
              <form
                className="admin-sidebar__password-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  void handleChangePassword()
                }}
              >
                <label htmlFor="current-password">Password actual</label>
                <input
                  autoComplete="current-password"
                  disabled={isPasswordSaving}
                  id="current-password"
                  onChange={(event) => updatePasswordField('current_password', event.target.value)}
                  type="password"
                  value={passwordForm.current_password}
                />
                {passwordFieldErrors.current_password && (
                  <p className="login-error">{passwordFieldErrors.current_password}</p>
                )}

                <label htmlFor="new-password">Nueva password</label>
                <input
                  autoComplete="new-password"
                  disabled={isPasswordSaving}
                  id="new-password"
                  onChange={(event) => updatePasswordField('new_password', event.target.value)}
                  type="password"
                  value={passwordForm.new_password}
                />
                {passwordFieldErrors.new_password && <p className="login-error">{passwordFieldErrors.new_password}</p>}

                <label htmlFor="confirm-new-password">Confirmar nueva password</label>
                <input
                  autoComplete="new-password"
                  disabled={isPasswordSaving}
                  id="confirm-new-password"
                  onChange={(event) => updatePasswordField('confirm_new_password', event.target.value)}
                  type="password"
                  value={passwordForm.confirm_new_password}
                />
                {passwordFieldErrors.confirm_new_password && (
                  <p className="login-error">{passwordFieldErrors.confirm_new_password}</p>
                )}

                {passwordGeneralError && <p className="login-error">{passwordGeneralError}</p>}

                <button className="admin-sidebar__password-submit" disabled={isPasswordSaving} type="submit">
                  {isPasswordSaving ? 'Actualizando...' : 'Actualizar password'}
                </button>
              </form>
            )}
          </div>
        </nav>
      </aside>

      {isOpen && <button aria-label="Cerrar menu" className="admin-overlay" onClick={onClose} type="button" />}
    </>
  )
}
