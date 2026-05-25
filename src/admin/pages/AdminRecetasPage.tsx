import { useEffect, useMemo, useState } from 'react'
import {
  actualizarReceta,
  crearReceta,
  eliminarReceta,
  getRecetas,
  type EstadoReceta,
  type RecetaPaciente,
} from '../../services/recetasService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import { getPacientes, type Paciente } from '../../services/pacientesService'
import '../components/RelacionModal.css'
import './style.css/AdminRecetasPage.css'

const ESTADOS_RECETA: EstadoReceta[] = ['Activa', 'Vencida', 'Suspendida']

const FORM_VACIO: RecetaPaciente = {
  id_paciente: 0,
  medico_prescriptor: '',
  fecha_prescripcion: '',
  fecha_vencimiento: '',
  diagnostico_receta: '',
  estado: 'Activa',
}

function toPatientLabel(paciente: Paciente) {
  return `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
}

export function AdminRecetasPage() {
  const { can } = useRoleAccess()
  const [recetas, setRecetas] = useState<RecetaPaciente[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [formulario, setFormulario] = useState<RecetaPaciente>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState<number | null>(null)
  const [formError, setFormError] = useState('')
  const puedeCrear = can('recetas.create')
  const puedeEditar = can('recetas.edit')
  const puedeEliminar = can('recetas.delete')

  const pacientesMap = useMemo(
    () => new Map<number, string>(pacientes.map((paciente) => [paciente.id_paciente ?? 0, toPatientLabel(paciente)])),
    [pacientes],
  )

  const recetasFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()

    if (!termino) {
      return recetas
    }

    return recetas.filter((receta) => {
      const paciente = pacientes.find((item) => item.id_paciente === receta.id_paciente)
      const textoPaciente = paciente
        ? `${paciente.dni} ${paciente.nombres} ${paciente.apellidos}`.toLowerCase()
        : ''

      return textoPaciente.includes(termino)
    })
  }, [busqueda, pacientes, recetas])

  const cargarDatos = async () => {
    setIsLoading(true)
    setFetchError('')

    try {
      const [recetasRes, pacientesRes] = await Promise.all([getRecetas(), getPacientes()])
      setRecetas(recetasRes.data)
      setPacientes(pacientesRes.data)
    } catch {
      setFetchError('No se pudo cargar la lista de recetas.')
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

  const abrirEditar = (item: RecetaPaciente) => {
    if (!puedeEditar) {
      return
    }

    setFormulario({ ...FORM_VACIO, ...item })
    setEditandoId(item.id_receta ?? null)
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
      setFormError('No tienes permisos para guardar recetas.')
      return
    }

    if (
      !formulario.id_paciente ||
      !formulario.medico_prescriptor.trim() ||
      !formulario.fecha_prescripcion ||
      !formulario.fecha_vencimiento ||
      !formulario.diagnostico_receta.trim()
    ) {
      setFormError('Completa paciente, medico, fechas y diagnostico.')
      return
    }

    setGuardando(true)
    setFormError('')

    try {
      if (editandoId !== null) {
        await actualizarReceta(editandoId, formulario)
      } else {
        await crearReceta(formulario)
      }

      await cargarDatos()
      cerrarFormulario()
    } catch {
      setFormError('No se pudo guardar la receta.')
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number) => {
    if (!puedeEliminar) {
      return
    }

    if (!window.confirm('¿Eliminar esta receta?')) return

    setEliminandoId(id)

    try {
      await eliminarReceta(id)
      await cargarDatos()
    } catch {
      alert('No se pudo eliminar la receta.')
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Recetas medicas</h2>
        {puedeCrear && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            Nueva receta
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
              <th>Medico</th>
              <th>Prescripcion</th>
              <th>Vencimiento</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {recetasFiltradas.map((item) => (
              <tr key={item.id_receta ?? `${item.id_paciente}-${item.fecha_prescripcion}-${item.medico_prescriptor}`}>
                <td>{item.id_receta ?? '-'}</td>
                <td>{pacientesMap.get(item.id_paciente) ?? `Paciente #${item.id_paciente}`}</td>
                <td>{item.medico_prescriptor}</td>
                <td>{item.fecha_prescripcion}</td>
                <td>{item.fecha_vencimiento}</td>
                <td>
                  <span className={`med-status med-status--${item.estado.toLowerCase()}`}>{item.estado}</span>
                </td>
                <td className="admin-table-actions">
                  {puedeEditar && (
                    <button className="admin-icon-btn admin-icon-btn--edit" onClick={() => abrirEditar(item)} type="button">
                      ⚙️
                    </button>
                  )}
                  {puedeEliminar && (
                    <button
                      className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === item.id_receta ? ' admin-icon-btn--disabled' : ''}`}
                      disabled={eliminandoId === item.id_receta || typeof item.id_receta !== 'number'}
                      onClick={() => item.id_receta && void eliminar(item.id_receta)}
                      type="button"
                    >
                      🗑️
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {mostrarFormulario && (puedeCrear || puedeEditar) && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog med-modal-wide">
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">
              ✖
            </button>

            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar receta' : 'Nueva receta'}</h3>

            <div className="admin-form-grid med-form-grid">
              <div>
                <label className="admin-form-label" htmlFor="receta-paciente">
                  Paciente
                </label>
                <select
                  className="admin-form-field"
                  id="receta-paciente"
                  onChange={(event) => setFormulario({ ...formulario, id_paciente: Number(event.target.value) })}
                  value={formulario.id_paciente || ''}
                >
                  <option value="">Seleccionar paciente</option>
                  {pacientes
                    .filter((paciente) => typeof paciente.id_paciente === 'number')
                    .map((paciente) => (
                      <option key={paciente.id_paciente} value={paciente.id_paciente}>
                        {toPatientLabel(paciente)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="admin-form-label" htmlFor="receta-medico">
                  Medico prescriptor
                </label>
                <input
                  className="admin-form-field"
                  id="receta-medico"
                  onChange={(event) => setFormulario({ ...formulario, medico_prescriptor: event.target.value })}
                  type="text"
                  value={formulario.medico_prescriptor}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="receta-fecha-prescripcion">
                  Fecha prescripcion
                </label>
                <input
                  className="admin-form-field"
                  id="receta-fecha-prescripcion"
                  onChange={(event) => setFormulario({ ...formulario, fecha_prescripcion: event.target.value })}
                  type="date"
                  value={formulario.fecha_prescripcion}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="receta-fecha-vencimiento">
                  Fecha vencimiento
                </label>
                <input
                  className="admin-form-field"
                  id="receta-fecha-vencimiento"
                  onChange={(event) => setFormulario({ ...formulario, fecha_vencimiento: event.target.value })}
                  type="date"
                  value={formulario.fecha_vencimiento}
                />
              </div>

              <div className="med-form-col-full">
                <label className="admin-form-label" htmlFor="receta-diagnostico">
                  Diagnostico
                </label>
                <textarea
                  className="admin-form-field med-textarea"
                  id="receta-diagnostico"
                  onChange={(event) => setFormulario({ ...formulario, diagnostico_receta: event.target.value })}
                  rows={3}
                  value={formulario.diagnostico_receta}
                />
              </div>

              <div>
                <label className="admin-form-label" htmlFor="receta-estado">
                  Estado
                </label>
                <select
                  className="admin-form-field"
                  id="receta-estado"
                  onChange={(event) => setFormulario({ ...formulario, estado: event.target.value as EstadoReceta })}
                  value={formulario.estado}
                >
                  {ESTADOS_RECETA.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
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
