import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  actualizarAdministracion,
  crearAdministracion,
  eliminarAdministracion,
  getAdministraciones,
  type AdministracionMedicacion,
  type EstadoAdministracion,
} from '../../services/administracionesMedicacionService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import { getMedicaciones, type MedicacionPaciente } from '../../services/medicacionesService'
import { getPacientes, type Paciente } from '../../services/pacientesService'
import { getStoredAuthUser } from '../../auth/AuthStore'
import '../components/RelacionModal.css'
import './style.css/AdminAdministracionesPage.css'

const ESTADOS: EstadoAdministracion[] = ['Entregado', 'Rechazado', 'Omitido']

type AdministracionFormState = {
  id_medicacion: number
  fecha_hora_programada: string
  fecha_hora_real: string
  cantidad_administrada: string
  estado: EstadoAdministracion
  motivo_rechazo: string
}

const FORM_VACIO: AdministracionFormState = {
  id_medicacion: 0,
  fecha_hora_programada: '',
  fecha_hora_real: '',
  cantidad_administrada: '',
  estado: 'Entregado',
  motivo_rechazo: '',
}

function toInputDateTime(value: string | null | undefined) {
  if (!value) return ''

  const normalized = value.replace('Z', '')
  return normalized.slice(0, 16)
}

function toApiDateTime(value: string) {
  if (!value) return ''
  return `${value}:00`
}

function formatDateTimeLabel(value: string | null | undefined) {
  if (!value) return '-'
  return value.replace('T', ' ').replace('Z', '')
}

function getApiErrorMessage(error: unknown, fallbackMessage: string) {
  if (!axios.isAxiosError(error)) {
    return fallbackMessage
  }

  const data = error.response?.data

  if (!data) {
    return fallbackMessage
  }

  if (typeof data === 'string') {
    return data
  }

  if (typeof data !== 'object') {
    return fallbackMessage
  }

  const detail = (data as { detail?: unknown }).detail
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }

  const nonFieldErrors = (data as { non_field_errors?: unknown }).non_field_errors
  if (Array.isArray(nonFieldErrors)) {
    const firstText = nonFieldErrors.find(
      (value): value is string => typeof value === 'string' && value.trim().length > 0,
    )
    if (firstText) {
      return firstText
    }
  }

  for (const [field, value] of Object.entries(data as Record<string, unknown>)) {
    if (typeof value === 'string' && value.trim()) {
      return `${field}: ${value}`
    }

    if (Array.isArray(value)) {
      const firstText = value.find(
        (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
      )
      if (firstText) {
        return `${field}: ${firstText}`
      }
    }
  }

  return fallbackMessage
}

function normalizeCantidad(value: string) {
  return value.trim().replace(',', '.')
}

function toMedicacionLabel(medicacion: MedicacionPaciente) {
  return `#${medicacion.id_medicacion} - ${medicacion.nombre_medicamento}`
}

function toPacienteLabel(paciente: Paciente) {
  return `${paciente.nombres} ${paciente.apellidos}`.trim() || `Paciente #${paciente.id_paciente ?? '-'}`
}

export function AdminAdministracionesPage() {
  const { can } = useRoleAccess()
  const [administraciones, setAdministraciones] = useState<AdministracionMedicacion[]>([])
  const [medicaciones, setMedicaciones] = useState<MedicacionPaciente[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [formulario, setFormulario] = useState<AdministracionFormState>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState<number | null>(null)
  const [formError, setFormError] = useState('')
  const puedeCrear = can('administraciones.create')
  const puedeEditar = can('administraciones.edit')
  const puedeEliminar = can('administraciones.delete')

  const medicacionesMap = useMemo(
    () =>
      new Map<number, string>(
        medicaciones.map((medicacion) => [medicacion.id_medicacion ?? 0, toMedicacionLabel(medicacion)]),
      ),
    [medicaciones],
  )

  const medicacionesPacienteMap = useMemo(
    () => new Map<number, number>(medicaciones.map((medicacion) => [medicacion.id_medicacion ?? 0, medicacion.id_paciente])),
    [medicaciones],
  )

  const pacientesMap = useMemo(
    () => new Map<number, string>(pacientes.map((paciente) => [paciente.id_paciente ?? 0, toPacienteLabel(paciente)])),
    [pacientes],
  )

  const pacientesBusquedaMap = useMemo(
    () =>
      new Map<number, string>(
        pacientes.map((paciente) => [
          paciente.id_paciente ?? 0,
          `${paciente.dni} ${paciente.nombres} ${paciente.apellidos}`.toLowerCase(),
        ]),
      ),
    [pacientes],
  )

  const administracionesFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()

    if (!termino) {
      return administraciones
    }

    return administraciones.filter((administracion) => {
      const pacienteId = medicacionesPacienteMap.get(administracion.id_medicacion)

      if (!pacienteId) {
        return false
      }

      return (pacientesBusquedaMap.get(pacienteId) ?? '').includes(termino)
    })
  }, [administraciones, busqueda, medicacionesPacienteMap, pacientesBusquedaMap])

  const cargarDatos = async () => {
    setIsLoading(true)
    setFetchError('')

    try {
      const [administracionesRes, medicacionesRes, pacientesRes] = await Promise.allSettled([
        getAdministraciones(),
        getMedicaciones(),
        getPacientes(),
      ])

      if (administracionesRes.status !== 'fulfilled' || medicacionesRes.status !== 'fulfilled') {
        throw new Error('required-data-failed')
      }

      setAdministraciones(administracionesRes.value.data)
      setMedicaciones(medicacionesRes.value.data)

      if (pacientesRes.status === 'fulfilled') {
        setPacientes(pacientesRes.value.data)
      } else {
        setPacientes([])
      }
    } catch {
      setFetchError('No se pudo cargar la lista de administraciones.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void cargarDatos()
  }, [])

  const abrirCrear = () => {
    if (!puedeCrear) {
      return
    }

    setFormulario(FORM_VACIO)
    setEditandoId(null)
    setFormError('')
    setMostrarFormulario(true)
  }

  const abrirEditar = (item: AdministracionMedicacion) => {
    if (!puedeEditar) {
      return
    }

    setFormulario({
      id_medicacion: item.id_medicacion,
      fecha_hora_programada: toInputDateTime(item.fecha_hora_programada),
      fecha_hora_real: toInputDateTime(item.fecha_hora_real),
      cantidad_administrada: item.cantidad_administrada,
      estado: item.estado,
      motivo_rechazo: item.motivo_rechazo ?? '',
    })
    setEditandoId(item.id_admin ?? null)
    setFormError('')
    setMostrarFormulario(true)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setEditandoId(null)
    setFormError('')
  }

  const guardar = async () => {
    if ((editandoId === null && !puedeCrear) || (editandoId !== null && !puedeEditar)) {
      setFormError('No tienes permisos para guardar administraciones.')
      return
    }

    if (!formulario.id_medicacion || !formulario.fecha_hora_programada || !formulario.cantidad_administrada.trim()) {
      setFormError('Completa medicacion, fecha programada y cantidad administrada.')
      return
    }

    if (!medicaciones.some((medicacion) => medicacion.id_medicacion === formulario.id_medicacion)) {
      setFormError('La medicacion seleccionada ya no existe. Actualiza la lista e intenta de nuevo.')
      return
    }

    if (formulario.estado === 'Entregado' && !formulario.fecha_hora_real) {
      setFormError('Para estado Entregado debes registrar la fecha/hora real.')
      return
    }

    if (formulario.estado === 'Rechazado' && !formulario.motivo_rechazo.trim()) {
      setFormError('Ingresa el motivo de rechazo para este estado.')
      return
    }

    const cantidadNormalizada = normalizeCantidad(formulario.cantidad_administrada)
    if (!/^\d+(\.\d+)?$/.test(cantidadNormalizada)) {
      setFormError('La cantidad administrada debe ser numerica (ejemplo: 1 o 1.50).')
      return
    }

    const authUser = getStoredAuthUser()
    const nombrePersonalEntrega = authUser?.fullName?.trim() || authUser?.username?.trim() || null

    const payload: AdministracionMedicacion = {
      id_medicacion: formulario.id_medicacion,
      nombre_personal_entrega: nombrePersonalEntrega,
      fecha_hora_programada: toApiDateTime(formulario.fecha_hora_programada),
      fecha_hora_real: formulario.fecha_hora_real ? toApiDateTime(formulario.fecha_hora_real) : null,
      cantidad_administrada: cantidadNormalizada,
      estado: formulario.estado,
      motivo_rechazo: formulario.estado === 'Rechazado' ? formulario.motivo_rechazo.trim() : null,
    }

    setGuardando(true)
    setFormError('')

    try {
      if (editandoId !== null) {
        await actualizarAdministracion(editandoId, payload)
      } else {
        await crearAdministracion(payload)
      }

      await cargarDatos()
      cerrarFormulario()
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'No se pudo guardar la administracion.'))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number) => {
    if (!puedeEliminar) {
      return
    }

    if (!window.confirm('¿Eliminar esta administracion?')) return

    setEliminandoId(id)

    try {
      await eliminarAdministracion(id)
      await cargarDatos()
    } catch {
      alert('No se pudo eliminar la administracion.')
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Administraciones de medicacion</h2>
        {puedeCrear && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            Nueva administracion
          </button>
        )}
      </div>

      <div className="admin-crud-search">
        <input
          type="text"
          className="admin-form-field admin-crud-search-input"
          placeholder="Buscar por DNI, nombre o apellido"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>

      {isLoading ? (
        <p>Cargando...</p>
      ) : fetchError ? (
        <p className="login-error">{fetchError}</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Paciente</th>
              <th>Medicacion</th>
              <th>Personal</th>
              <th>Programada</th>
              <th>Real</th>
              <th>Estado</th>
              <th>Cantidad</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {administracionesFiltradas.map((item) => {
              const pacienteId = medicacionesPacienteMap.get(item.id_medicacion)

              return (
                <tr key={item.id_admin ?? `${item.id_medicacion}-${item.fecha_hora_programada}`}>
                  <td>{item.id_admin ?? '-'}</td>
                  <td>{pacienteId ? pacientesMap.get(pacienteId) ?? `Paciente #${pacienteId}` : '-'}</td>
                  <td>{medicacionesMap.get(item.id_medicacion) ?? `Medicacion #${item.id_medicacion}`}</td>
                  <td>
                    {item.nombre_personal_entrega?.trim() ||
                      (item.id_personal_entrega ? `Usuario #${item.id_personal_entrega}` : 'Sin nombre')}
                  </td>
                  <td>{formatDateTimeLabel(item.fecha_hora_programada)}</td>
                  <td>{formatDateTimeLabel(item.fecha_hora_real)}</td>
                  <td>
                    <span className={`med-status med-status--${item.estado.toLowerCase()}`}>{item.estado}</span>
                    {item.estado === 'Rechazado' && item.motivo_rechazo ? (
                      <div className="med-subtext">{item.motivo_rechazo}</div>
                    ) : null}
                  </td>
                  <td>{item.cantidad_administrada}</td>
                  <td className="admin-table-actions">
                    {puedeEditar && (
                      <button className="admin-icon-btn admin-icon-btn--edit" onClick={() => abrirEditar(item)} type="button">
                        ⚙️
                      </button>
                    )}
                    {puedeEliminar && (
                      <button
                        className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === item.id_admin ? ' admin-icon-btn--disabled' : ''}`}
                        disabled={eliminandoId === item.id_admin || typeof item.id_admin !== 'number'}
                        onClick={() => item.id_admin && void eliminar(item.id_admin)}
                        type="button"
                      >
                        🗑️
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {mostrarFormulario && (puedeCrear || puedeEditar) && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog med-modal-wide">
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">
              ✖
            </button>

            <h3 className="relacion-modal-title">
              {editandoId !== null ? 'Editar administracion' : 'Nueva administracion'}
            </h3>

            <div className="admin-form-grid med-form-grid">
              <div>
                <label className="admin-form-label" htmlFor="admin-medicacion">
                  Medicacion
                </label>
                <select
                  className="admin-form-field"
                  id="admin-medicacion"
                  onChange={(event) => setFormulario({ ...formulario, id_medicacion: Number(event.target.value) })}
                  value={formulario.id_medicacion || ''}
                >
                  <option value="">Seleccionar medicacion</option>
                  {medicaciones
                    .filter((medicacion) => typeof medicacion.id_medicacion === 'number')
                    .map((medicacion) => (
                      <option key={medicacion.id_medicacion} value={medicacion.id_medicacion}>
                        {toMedicacionLabel(medicacion)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="admin-form-label" htmlFor="admin-programada">
                  Fecha/hora programada
                </label>
                <input
                  className="admin-form-field"
                  id="admin-programada"
                  onChange={(event) => setFormulario({ ...formulario, fecha_hora_programada: event.target.value })}
                  type="datetime-local"
                  value={formulario.fecha_hora_programada}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="admin-real">
                  Fecha/hora real
                </label>
                <input
                  className="admin-form-field"
                  id="admin-real"
                  onChange={(event) => setFormulario({ ...formulario, fecha_hora_real: event.target.value })}
                  type="datetime-local"
                  value={formulario.fecha_hora_real}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="admin-cantidad">
                  Cantidad administrada
                </label>
                <input
                  className="admin-form-field"
                  id="admin-cantidad"
                  onChange={(event) => setFormulario({ ...formulario, cantidad_administrada: event.target.value })}
                  min="0"
                  step="0.01"
                  type="number"
                  value={formulario.cantidad_administrada}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="admin-estado">
                  Estado
                </label>
                <select
                  className="admin-form-field"
                  id="admin-estado"
                  onChange={(event) => setFormulario({ ...formulario, estado: event.target.value as EstadoAdministracion })}
                  value={formulario.estado}
                >
                  {ESTADOS.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>

              <div className="med-form-col-full">
                <label className="admin-form-label" htmlFor="admin-motivo">
                  Motivo rechazo
                </label>
                <textarea
                  className="admin-form-field med-textarea"
                  id="admin-motivo"
                  onChange={(event) => setFormulario({ ...formulario, motivo_rechazo: event.target.value })}
                  rows={2}
                  value={formulario.motivo_rechazo}
                />
              </div>
            </div>

            {formError && <p className="login-error">{formError}</p>}

            <div className="admin-actions-row">
              <button className="admin-primary-btn" disabled={guardando} onClick={() => void guardar()} type="button">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
              <button className="admin-danger-btn" disabled={guardando} onClick={cerrarFormulario} type="button">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
