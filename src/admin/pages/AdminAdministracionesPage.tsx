import { useEffect, useMemo, useState } from 'react'
import {
  actualizarAdministracion,
  crearAdministracion,
  eliminarAdministracion,
  getAdministraciones,
  type AdministracionMedicacion,
  type EstadoAdministracion,
} from '../../services/administracionesMedicacionService'
import { getMedicaciones, type MedicacionPaciente } from '../../services/medicacionesService'
import { listUsuarios, type UsuarioListItem } from '../../services/usuariosService'
import '../components/RelacionModal.css'
import './style.css/AdminAdministracionesPage.css'

const ESTADOS: EstadoAdministracion[] = ['Entregado', 'Rechazado', 'Omitido']

type AdministracionFormState = {
  id_medicacion: number
  id_personal_entrega: number | null
  fecha_hora_programada: string
  fecha_hora_real: string
  cantidad_administrada: string
  estado: EstadoAdministracion
  motivo_rechazo: string
}

const FORM_VACIO: AdministracionFormState = {
  id_medicacion: 0,
  id_personal_entrega: null,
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

function toMedicacionLabel(medicacion: MedicacionPaciente) {
  return `#${medicacion.id_medicacion} - ${medicacion.nombre_medicamento}`
}

function toUsuarioLabel(usuario: UsuarioListItem) {
  return `${usuario.nombreCompleto} (${usuario.rol || 'Sin rol'})`
}

export function AdminAdministracionesPage() {
  const [administraciones, setAdministraciones] = useState<AdministracionMedicacion[]>([])
  const [medicaciones, setMedicaciones] = useState<MedicacionPaciente[]>([])
  const [usuarios, setUsuarios] = useState<UsuarioListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [formulario, setFormulario] = useState<AdministracionFormState>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState<number | null>(null)
  const [formError, setFormError] = useState('')

  const medicacionesMap = useMemo(
    () =>
      new Map<number, string>(
        medicaciones.map((medicacion) => [medicacion.id_medicacion ?? 0, toMedicacionLabel(medicacion)]),
      ),
    [medicaciones],
  )

  const usuariosMap = useMemo(
    () => new Map<number, string>(usuarios.map((usuario) => [Number(usuario.id), toUsuarioLabel(usuario)])),
    [usuarios],
  )

  const usuariosNumericos = useMemo(
    () => usuarios.filter((usuario) => typeof usuario.id === 'number'),
    [usuarios],
  )

  const cargarDatos = async () => {
    setIsLoading(true)
    setFetchError('')

    try {
      const [administracionesRes, medicacionesRes, usuariosRes] = await Promise.all([
        getAdministraciones(),
        getMedicaciones(),
        listUsuarios({ forceRefresh: true }),
      ])
      setAdministraciones(administracionesRes.data)
      setMedicaciones(medicacionesRes.data)
      setUsuarios(usuariosRes)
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
    setFormulario(FORM_VACIO)
    setEditandoId(null)
    setFormError('')
    setMostrarFormulario(true)
  }

  const abrirEditar = (item: AdministracionMedicacion) => {
    setFormulario({
      id_medicacion: item.id_medicacion,
      id_personal_entrega: item.id_personal_entrega ?? null,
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
    if (!formulario.id_medicacion || !formulario.fecha_hora_programada || !formulario.cantidad_administrada.trim()) {
      setFormError('Completa medicacion, fecha programada y cantidad administrada.')
      return
    }

    if (formulario.estado === 'Rechazado' && !formulario.motivo_rechazo.trim()) {
      setFormError('Ingresa el motivo de rechazo para este estado.')
      return
    }

    const payload: AdministracionMedicacion = {
      id_medicacion: formulario.id_medicacion,
      id_personal_entrega: formulario.id_personal_entrega || null,
      fecha_hora_programada: toApiDateTime(formulario.fecha_hora_programada),
      fecha_hora_real: formulario.fecha_hora_real ? toApiDateTime(formulario.fecha_hora_real) : null,
      cantidad_administrada: formulario.cantidad_administrada,
      estado: formulario.estado,
      motivo_rechazo: formulario.motivo_rechazo || null,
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
    } catch {
      setFormError('No se pudo guardar la administracion.')
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number) => {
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
        <button className="admin-header__logout" onClick={abrirCrear} type="button">
          Nueva administracion
        </button>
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
            {administraciones.map((item) => (
              <tr key={item.id_admin ?? `${item.id_medicacion}-${item.fecha_hora_programada}`}>
                <td>{item.id_admin ?? '-'}</td>
                <td>{medicacionesMap.get(item.id_medicacion) ?? `Medicacion #${item.id_medicacion}`}</td>
                <td>
                  {item.id_personal_entrega
                    ? usuariosMap.get(item.id_personal_entrega) ?? `Usuario #${item.id_personal_entrega}`
                    : '-'}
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
                  <button className="admin-icon-btn admin-icon-btn--edit" onClick={() => abrirEditar(item)} type="button">
                    ⚙️
                  </button>
                  <button
                    className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === item.id_admin ? ' admin-icon-btn--disabled' : ''}`}
                    disabled={eliminandoId === item.id_admin || typeof item.id_admin !== 'number'}
                    onClick={() => item.id_admin && void eliminar(item.id_admin)}
                    type="button"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {mostrarFormulario && (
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
                <label className="admin-form-label" htmlFor="admin-personal">
                  Personal entrega
                </label>
                <select
                  className="admin-form-field"
                  id="admin-personal"
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      id_personal_entrega: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                  value={formulario.id_personal_entrega ?? ''}
                >
                  <option value="">Sin asignar</option>
                  {usuariosNumericos.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {toUsuarioLabel(usuario)}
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
                  type="text"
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
