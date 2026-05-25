import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  clearUsuariosCache,
  createUsuario,
  deleteUsuario,
  listUsuarios,
  readUsuariosCache,
  updateUsuario,
  type UsuarioFormData,
  type UsuarioListItem,
  writeUsuariosCache,
} from '../../services/usuariosService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import './style.css/AdminResidentsPage.css'
import '../components/RelacionModal.css'

const ROLES_USUARIO = [
  'administrador',
  'enfermero jefe',
  'tecnico enfermero',
  'nutricionista',
  'cocineros',
  'mantenimiento',
] as const

const ROLES_USUARIO_NUEVOS = ROLES_USUARIO.filter((rol) => rol !== 'cocineros' && rol !== 'mantenimiento')

const ESTADOS_USUARIO = ['Activo', 'Inactivo'] as const
const TIPOS_ASIGNACION = ['horas', 'turno'] as const

const FORM_VACIO: UsuarioFormData = {
  dni: '',
  nombres: '',
  apellidos: '',
  movil: '',
  direccion: '',
  rol: ROLES_USUARIO[0],
  tipo_asignacion_horaria: TIPOS_ASIGNACION[0],
  sueldo_base: '',
  estado: ESTADOS_USUARIO[0],
  usuario: '',
  password: '',
}

export function AdminResidentsPage() {
  const { can } = useRoleAccess()
  const [usuarios, setUsuarios] = useState<UsuarioListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  const [formulario, setFormulario] = useState<UsuarioFormData>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | string | null>(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [formError, setFormError] = useState('')

  const rolesDisponiblesFormulario =
    editandoId === null || ROLES_USUARIO_NUEVOS.includes(formulario.rol as (typeof ROLES_USUARIO_NUEVOS)[number])
      ? ROLES_USUARIO_NUEVOS
      : [formulario.rol, ...ROLES_USUARIO_NUEVOS]

  const toUsuarioListItemFromForm = (id: number | string, form: UsuarioFormData): UsuarioListItem => {
    const nombreCompleto = `${form.nombres} ${form.apellidos}`.trim()

    return {
      id,
      nombres: form.nombres,
      apellidos: form.apellidos,
      nombreCompleto: nombreCompleto || form.usuario || 'Sin nombre',
      dni: form.dni,
      movil: form.movil,
      direccion: form.direccion,
      rol: form.rol,
      estado: form.estado,
      tipoAsignacionHoraria: form.tipo_asignacion_horaria,
      sueldoBase: form.sueldo_base || '',
      usuario: form.usuario,
    }
  }

  const updateUsuariosStateAndCache = (nextUsuarios: UsuarioListItem[]) => {
    setUsuarios(nextUsuarios)
    writeUsuariosCache(nextUsuarios)
  }

  const loadUsuarios = async (options?: { forceRefresh?: boolean; background?: boolean }) => {
    if (!options?.background) {
      setIsLoading(true)
      setFetchError('')
    }

    try {
      const data = await listUsuarios(options)
      setUsuarios(data)
      writeUsuariosCache(data)
    } catch (requestError) {
      if (!options?.background) {
        if (axios.isAxiosError<{ detail?: string }>(requestError)) {
          setFetchError(requestError.response?.data?.detail || 'No se pudo cargar la lista de usuarios.')
        } else {
          setFetchError('No se pudo cargar la lista de usuarios.')
        }
      }
    } finally {
      if (!options?.background) {
        setIsLoading(false)
      }
    }
  }

  useEffect(() => {
    const cached = readUsuariosCache()

    if (cached) {
      setUsuarios(cached)
      setIsLoading(false)
      void loadUsuarios({ forceRefresh: true, background: true })
      return
    }

    void loadUsuarios()
  }, [])

  const abrirCrear = () => {
    if (!can('users.create')) {
      return
    }

    setFormulario(FORM_VACIO)
    setEditandoId(null)
    setFormError('')
    setMostrarFormulario(true)
  }

  const abrirEditar = (usuario: UsuarioListItem) => {
    if (!can('users.editAny')) {
      return
    }

    setFormulario({
      dni: usuario.dni,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      movil: usuario.movil,
      direccion: usuario.direccion,
      rol: usuario.rol || ROLES_USUARIO[0],
      tipo_asignacion_horaria: usuario.tipoAsignacionHoraria || TIPOS_ASIGNACION[0],
      sueldo_base: usuario.sueldoBase,
      estado: usuario.estado || ESTADOS_USUARIO[0],
      usuario: usuario.usuario,
      password: '',
    })
    setEditandoId(usuario.id)
    setFormError('')
    setMostrarFormulario(true)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setEditandoId(null)
    setFormError('')
  }

  const guardar = async () => {
    if ((editandoId === null && !can('users.create')) || (editandoId !== null && !can('users.editAny'))) {
      setFormError('No tienes permisos para guardar usuarios.')
      return
    }

    if (!formulario.dni || !formulario.nombres || !formulario.apellidos || !formulario.rol) {
      setFormError('Completa los campos obligatorios: DNI, nombres, apellidos y rol.')
      return
    }

    const usuarioIngresado = formulario.usuario.trim()
    const contrasenaIngresada = (formulario.password || '').trim()
    const isEditing = editandoId !== null

    if (!isEditing && Boolean(usuarioIngresado) !== Boolean(contrasenaIngresada)) {
      setFormError('Si completas usuario tambien debes completar contrasena, y viceversa.')
      return
    }

    if (isEditing && contrasenaIngresada && !usuarioIngresado) {
      setFormError('Para actualizar contrasena debes indicar usuario.')
      return
    }

    setGuardando(true)
    setFormError('')

    try {
      if (editandoId !== null) {
        const actualizado = await updateUsuario(editandoId, formulario)

        const usuarioActualizado = actualizado ?? toUsuarioListItemFromForm(editandoId, formulario)

        updateUsuariosStateAndCache(
          usuarios.map((item) => (item.id === editandoId ? { ...item, ...usuarioActualizado, id: item.id } : item)),
        )
      } else {
        const creado = await createUsuario(formulario)

        if (creado) {
          updateUsuariosStateAndCache([creado, ...usuarios])
        } else {
          await loadUsuarios({ forceRefresh: true })
        }
      }

      cerrarFormulario()
    } catch (requestError) {
      if (axios.isAxiosError<Record<string, string[]>>(requestError) && requestError.response?.data) {
        const fields = requestError.response.data
        const firstError = Object.values(fields).flat()[0]
        setFormError(firstError || 'No se pudo guardar el usuario.')
      } else {
        setFormError('No se pudo guardar el usuario.')
      }
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number | string) => {
    if (!can('users.delete')) {
      return
    }

    if (typeof id !== 'number') {
      alert('No se puede eliminar este registro porque no tiene id valido.')
      return
    }

    if (!confirm('¿Eliminar este usuario?')) return

    try {
      await deleteUsuario(id)
      const nextUsuarios = usuarios.filter((usuario) => usuario.id !== id)
      updateUsuariosStateAndCache(nextUsuarios)
    } catch {
      alert('No se pudo eliminar el usuario.')
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Listado de usuarios</h2>
        {can('users.create') && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            + Nuevo usuario
          </button>
        )}
      </div>

      {mostrarFormulario && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar usuario' : 'Nuevo usuario'}</h3>
            <div className="admin-form-grid">
              <label className="admin-form-label" htmlFor="u-dni">
                DNI *
              </label>
              <input
                id="u-dni"
                onChange={(event) => setFormulario({ ...formulario, dni: event.target.value })}
                className="admin-form-field"
                value={formulario.dni}
              />

              <label className="admin-form-label" htmlFor="u-nombres">
                Nombres *
              </label>
              <input
                id="u-nombres"
                onChange={(event) => setFormulario({ ...formulario, nombres: event.target.value })}
                className="admin-form-field"
                value={formulario.nombres}
              />

              <label className="admin-form-label" htmlFor="u-apellidos">
                Apellidos *
              </label>
              <input
                id="u-apellidos"
                onChange={(event) => setFormulario({ ...formulario, apellidos: event.target.value })}
                className="admin-form-field"
                value={formulario.apellidos}
              />

              <label className="admin-form-label" htmlFor="u-movil">
                Movil
              </label>
              <input
                id="u-movil"
                onChange={(event) => setFormulario({ ...formulario, movil: event.target.value })}
                className="admin-form-field"
                value={formulario.movil}
              />

              <label className="admin-form-label" htmlFor="u-direccion">
                Direccion
              </label>
              <input
                id="u-direccion"
                onChange={(event) => setFormulario({ ...formulario, direccion: event.target.value })}
                className="admin-form-field"
                value={formulario.direccion}
              />

              <label className="admin-form-label" htmlFor="u-rol">
                Rol *
              </label>
              <select
                id="u-rol"
                onChange={(event) => setFormulario({ ...formulario, rol: event.target.value })}
                className="admin-form-field"
                value={formulario.rol}
              >
                {rolesDisponiblesFormulario.map((rol) => (
                  <option key={rol} value={rol}>
                    {rol}
                  </option>
                ))}
              </select>

              <label className="admin-form-label" htmlFor="u-tipo">
                Tipo de asignacion horaria
              </label>
              <select
                id="u-tipo"
                onChange={(event) =>
                  setFormulario({ ...formulario, tipo_asignacion_horaria: event.target.value })
                }
                className="admin-form-field"
                value={formulario.tipo_asignacion_horaria}
              >
                {TIPOS_ASIGNACION.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>

              <label className="admin-form-label" htmlFor="u-sueldo">
                Sueldo base
              </label>
              <input
                id="u-sueldo"
                onChange={(event) => setFormulario({ ...formulario, sueldo_base: event.target.value })}
                className="admin-form-field"
                value={formulario.sueldo_base || ''}
              />

              <label className="admin-form-label" htmlFor="u-estado">
                Estado
              </label>
              <select
                id="u-estado"
                onChange={(event) => setFormulario({ ...formulario, estado: event.target.value })}
                className="admin-form-field"
                value={formulario.estado}
              >
                {ESTADOS_USUARIO.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>

              <label className="admin-form-label" htmlFor="u-usuario">
                Usuario {editandoId !== null ? '(opcional)' : '(opcional, junto con contrasena)'}
              </label>
              <input
                autoComplete="off"
                autoCorrect="off"
                id="u-usuario"
                name="nuevo-usuario-admin"
                onChange={(event) => setFormulario({ ...formulario, usuario: event.target.value })}
                placeholder={editandoId !== null ? 'Solo modifica si deseas cambiar usuario' : 'Si lo completas, agrega contrasena'}
                className="admin-form-field"
                value={formulario.usuario}
              />

              <label className="admin-form-label" htmlFor="u-password">
                Contrasena {editandoId !== null ? '(opcional, solo para cambiarla)' : '(opcional, junto con usuario)'}
              </label>
              <input
                autoComplete="new-password"
                id="u-password"
                name="nueva-contrasena-admin"
                onChange={(event) => setFormulario({ ...formulario, password: event.target.value })}
                placeholder={editandoId !== null ? 'Deja vacio si no deseas cambiarla' : 'Si la completas, agrega usuario'}
                className="admin-form-field"
                type="password"
                value={formulario.password || ''}
              />

              {formError && <p className="login-error">{formError}</p>}

              <div className="admin-actions-row">
                {(editandoId === null ? can('users.create') : can('users.editAny')) && (
                  <button
                    disabled={guardando}
                    onClick={() => guardar()}
                    className="admin-primary-btn"
                    type="button"
                  >
                    {guardando ? 'Guardando...' : 'Guardar'}
                  </button>
                )}
                <button className="admin-header__logout" disabled={guardando} onClick={cerrarFormulario} type="button">
                  Cancelar
                </button>
                {editandoId !== null && can('users.delete') && (
                  <button
                    className="schedule-danger-btn"
                    disabled={guardando}
                    onClick={() => eliminar(editandoId)}
                    type="button"
                  >
                    Eliminar usuario
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <article className="admin-panel">
        {isLoading && <p>Cargando usuarios...</p>}

        {!isLoading && fetchError && (
          <>
            <p className="login-error">{fetchError}</p>
            <button
              className="admin-header__logout"
              onClick={() => {
                clearUsuariosCache()
                void loadUsuarios({ forceRefresh: true })
              }}
              type="button"
            >
              Reintentar
            </button>
          </>
        )}

        {!isLoading && !fetchError && usuarios.length === 0 && <p>No hay usuarios registrados.</p>}

        {!isLoading && !fetchError && usuarios.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>DNI</th>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((usuario) => (
              <tr key={usuario.id}>
                <td>{usuario.nombreCompleto}</td>
                <td>{usuario.dni}</td>
                <td>{usuario.usuario || '-'}</td>
                <td>{usuario.rol}</td>
                <td>{usuario.estado}</td>
                <td className="admin-table-actions">
                  {can('users.editAny') && (
                    <button
                      className="admin-header__logout"
                      disabled={typeof usuario.id !== 'number'}
                      onClick={() => abrirEditar(usuario)}
                      type="button"
                    >
                      Editar
                    </button>
                  )}
                  {can('users.delete') && (
                    <button
                      disabled={typeof usuario.id !== 'number'}
                      onClick={() => void eliminar(usuario.id)}
                      className="admin-danger-btn"
                      type="button"
                    >
                      Eliminar
                    </button>
                  )}
                  {!can('users.editAny') && !can('users.delete') && <span>Sin acciones</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </article>
    </section>
  )
}
