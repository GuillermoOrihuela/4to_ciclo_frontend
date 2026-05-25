import { useEffect, useMemo, useState } from 'react'
import {
  actualizarMedicacion,
  crearMedicacion,
  eliminarMedicacion,
  getMedicaciones,
  type MedicacionPaciente,
  type TipoMedicacion,
  type ViaAdministracion,
} from '../../services/medicacionesService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import { getPacientes, type Paciente } from '../../services/pacientesService'
import { getRecetas, type RecetaPaciente } from '../../services/recetasService'
import '../components/RelacionModal.css'
import './style.css/AdminMedicacionesPage.css'

const TIPOS: TipoMedicacion[] = ['Pastilla', 'Jarabe', 'Inyectable', 'Crema']
const VIAS: ViaAdministracion[] = ['Oral', 'Topica', 'IV']

const FORM_VACIO: MedicacionPaciente = {
  id_paciente: 0,
  id_receta: null,
  nombre_medicamento: '',
  tipo: 'Pastilla',
  dosis: '',
  frecuencia: '',
  via_administracion: 'Oral',
  horarios_aplicacion: '',
  duracion_dias: 1,
  cantidad_disponible: '',
  unidad_medida: '',
  proveedor_o_familiar: '',
  fecha_ingreso: '',
  fecha_vencimiento: null,
  lote: '',
  observaciones: '',
}

function toPatientLabel(paciente: Paciente) {
  return `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
}

function toRecetaLabel(receta: RecetaPaciente) {
  return `#${receta.id_receta} - ${receta.diagnostico_receta}`
}

export function AdminMedicacionesPage() {
  const { can } = useRoleAccess()
  const [medicaciones, setMedicaciones] = useState<MedicacionPaciente[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [recetas, setRecetas] = useState<RecetaPaciente[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [formulario, setFormulario] = useState<MedicacionPaciente>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState<number | null>(null)
  const [formError, setFormError] = useState('')
  const puedeCrear = can('medicaciones.create')
  const puedeEditar = can('medicaciones.edit')
  const puedeEliminar = can('medicaciones.delete')

  const pacientesMap = useMemo(
    () => new Map<number, string>(pacientes.map((paciente) => [paciente.id_paciente ?? 0, toPatientLabel(paciente)])),
    [pacientes],
  )

  const recetasMap = useMemo(
    () => new Map<number, string>(recetas.map((receta) => [receta.id_receta ?? 0, toRecetaLabel(receta)])),
    [recetas],
  )

  const recetasDelPacienteSeleccionado = useMemo(
    () =>
      formulario.id_paciente
        ? recetas.filter(
            (receta) => receta.id_paciente === formulario.id_paciente && typeof receta.id_receta === 'number',
          )
        : [],
    [recetas, formulario.id_paciente],
  )

  const medicacionesFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()

    if (!termino) {
      return medicaciones
    }

    return medicaciones.filter((medicacion) => {
      const paciente = pacientes.find((item) => item.id_paciente === medicacion.id_paciente)
      const textoPaciente = paciente
        ? `${paciente.dni} ${paciente.nombres} ${paciente.apellidos}`.toLowerCase()
        : ''

      return textoPaciente.includes(termino)
    })
  }, [busqueda, medicaciones, pacientes])

  const cargarDatos = async () => {
    setIsLoading(true)
    setFetchError('')

    try {
      const [medicacionesRes, pacientesRes, recetasRes] = await Promise.all([
        getMedicaciones(),
        getPacientes(),
        getRecetas(),
      ])
      setMedicaciones(medicacionesRes.data)
      setPacientes(pacientesRes.data)
      setRecetas(recetasRes.data)
    } catch {
      setFetchError('No se pudo cargar la lista de medicaciones.')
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

  const abrirEditar = (item: MedicacionPaciente) => {
    if (!puedeEditar) {
      return
    }

    setFormulario({
      ...FORM_VACIO,
      ...item,
      id_receta: item.id_receta ?? null,
      fecha_vencimiento: item.fecha_vencimiento ?? null,
      lote: item.lote ?? '',
      observaciones: item.observaciones ?? '',
    })
    setEditandoId(item.id_medicacion ?? null)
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
      setFormError('No tienes permisos para guardar medicaciones.')
      return
    }

    if (
      !formulario.id_paciente ||
      !formulario.nombre_medicamento.trim() ||
      !formulario.dosis.trim() ||
      !formulario.frecuencia.trim() ||
      !formulario.horarios_aplicacion.trim() ||
      !formulario.unidad_medida.trim() ||
      !formulario.proveedor_o_familiar.trim() ||
      !formulario.fecha_ingreso
    ) {
      setFormError('Completa los campos obligatorios del medicamento.')
      return
    }

    if (!formulario.duracion_dias || formulario.duracion_dias <= 0) {
      setFormError('La duracion debe ser mayor que 0.')
      return
    }

    if (!formulario.cantidad_disponible.trim()) {
      setFormError('Ingresa la cantidad disponible.')
      return
    }

    if (
      formulario.id_receta &&
      !recetas.some(
        (receta) => receta.id_receta === formulario.id_receta && receta.id_paciente === formulario.id_paciente,
      )
    ) {
      setFormError('La receta seleccionada no corresponde al paciente elegido.')
      return
    }

    const payload: MedicacionPaciente = {
      ...formulario,
      id_receta: formulario.id_receta || null,
      fecha_vencimiento: formulario.fecha_vencimiento || null,
      lote: formulario.lote || null,
      observaciones: formulario.observaciones || null,
    }

    setGuardando(true)
    setFormError('')

    try {
      if (editandoId !== null) {
        await actualizarMedicacion(editandoId, payload)
      } else {
        await crearMedicacion(payload)
      }

      await cargarDatos()
      cerrarFormulario()
    } catch {
      setFormError('No se pudo guardar la medicacion.')
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number) => {
    if (!puedeEliminar) {
      return
    }

    if (!window.confirm('¿Eliminar esta medicacion?')) return

    setEliminandoId(id)

    try {
      await eliminarMedicacion(id)
      await cargarDatos()
    } catch {
      alert('No se pudo eliminar la medicacion.')
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Medicaciones de pacientes</h2>
        {puedeCrear && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            Nueva medicacion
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
              <th>Medicamento</th>
              <th>Dosis/Frecuencia</th>
              <th>Stock</th>
              <th>Ingreso</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {medicacionesFiltradas.map((item) => (
              <tr key={item.id_medicacion ?? `${item.id_paciente}-${item.nombre_medicamento}-${item.fecha_ingreso}`}>
                <td>{item.id_medicacion ?? '-'}</td>
                <td>{pacientesMap.get(item.id_paciente) ?? `Paciente #${item.id_paciente}`}</td>
                <td>
                  <strong>{item.nombre_medicamento}</strong>
                  <div className="med-subtext">{item.tipo}</div>
                  {item.id_receta ? <div className="med-subtext">{recetasMap.get(item.id_receta) ?? `Receta #${item.id_receta}`}</div> : null}
                </td>
                <td>
                  {item.dosis}
                  <div className="med-subtext">{item.frecuencia}</div>
                  <div className="med-subtext">{item.via_administracion}</div>
                </td>
                <td>
                  {item.cantidad_disponible} {item.unidad_medida}
                  <div className="med-subtext">{item.proveedor_o_familiar}</div>
                </td>
                <td>{item.fecha_ingreso}</td>
                <td className="admin-table-actions">
                  {puedeEditar && (
                    <button className="admin-icon-btn admin-icon-btn--edit" onClick={() => abrirEditar(item)} type="button">
                      ⚙️
                    </button>
                  )}
                  {puedeEliminar && (
                    <button
                      className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === item.id_medicacion ? ' admin-icon-btn--disabled' : ''}`}
                      disabled={eliminandoId === item.id_medicacion || typeof item.id_medicacion !== 'number'}
                      onClick={() => item.id_medicacion && void eliminar(item.id_medicacion)}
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
          <div className="relacion-modal-dialog med-modal-wide med-modal-xwide">
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">
              ✖
            </button>

            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar medicacion' : 'Nueva medicacion'}</h3>

            <div className="admin-form-grid med-form-grid med-form-grid-3">
              <div className="med-col-2">
                <label className="admin-form-label" htmlFor="med-paciente">
                  Paciente
                </label>
                <select
                  className="admin-form-field"
                  id="med-paciente"
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      id_paciente: Number(event.target.value),
                      id_receta: null,
                    })
                  }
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

              <div className="med-col-2">
                <label className="admin-form-label" htmlFor="med-receta">
                  Receta (opcional)
                </label>
                <select
                  className="admin-form-field"
                  disabled={!formulario.id_paciente}
                  id="med-receta"
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      id_receta: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                  value={formulario.id_receta ?? ''}
                >
                  <option value="">{formulario.id_paciente ? 'Sin receta' : 'Selecciona un paciente primero'}</option>
                  {recetasDelPacienteSeleccionado.map((receta) => (
                    <option key={receta.id_receta} value={receta.id_receta}>
                      {toRecetaLabel(receta)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="med-col-2">
                <label className="admin-form-label" htmlFor="med-nombre">
                  Nombre medicamento
                </label>
                <input
                  className="admin-form-field"
                  id="med-nombre"
                  onChange={(event) => setFormulario({ ...formulario, nombre_medicamento: event.target.value })}
                  type="text"
                  value={formulario.nombre_medicamento}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-tipo">
                  Tipo
                </label>
                <select
                  className="admin-form-field"
                  id="med-tipo"
                  onChange={(event) => setFormulario({ ...formulario, tipo: event.target.value as TipoMedicacion })}
                  value={formulario.tipo}
                >
                  {TIPOS.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-dosis">
                  Dosis
                </label>
                <input
                  className="admin-form-field"
                  id="med-dosis"
                  onChange={(event) => setFormulario({ ...formulario, dosis: event.target.value })}
                  type="text"
                  value={formulario.dosis}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-frecuencia">
                  Frecuencia
                </label>
                <input
                  className="admin-form-field"
                  id="med-frecuencia"
                  onChange={(event) => setFormulario({ ...formulario, frecuencia: event.target.value })}
                  type="text"
                  value={formulario.frecuencia}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-via">
                  Via administracion
                </label>
                <select
                  className="admin-form-field"
                  id="med-via"
                  onChange={(event) => setFormulario({ ...formulario, via_administracion: event.target.value as ViaAdministracion })}
                  value={formulario.via_administracion}
                >
                  {VIAS.map((via) => (
                    <option key={via} value={via}>
                      {via}
                    </option>
                  ))}
                </select>
              </div>

              <div className="med-col-2">
                <label className="admin-form-label" htmlFor="med-horarios">
                  Horarios aplicacion
                </label>
                <input
                  className="admin-form-field"
                  id="med-horarios"
                  onChange={(event) => setFormulario({ ...formulario, horarios_aplicacion: event.target.value })}
                  placeholder="06:00, 14:00, 22:00"
                  type="text"
                  value={formulario.horarios_aplicacion}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-duracion">
                  Duracion (dias)
                </label>
                <input
                  className="admin-form-field"
                  id="med-duracion"
                  min={1}
                  onChange={(event) => setFormulario({ ...formulario, duracion_dias: Number(event.target.value) || 0 })}
                  type="number"
                  value={formulario.duracion_dias}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-cantidad">
                  Cantidad disponible
                </label>
                <input
                  className="admin-form-field"
                  id="med-cantidad"
                  onChange={(event) => setFormulario({ ...formulario, cantidad_disponible: event.target.value })}
                  type="text"
                  value={formulario.cantidad_disponible}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-unidad">
                  Unidad medida
                </label>
                <input
                  className="admin-form-field"
                  id="med-unidad"
                  onChange={(event) => setFormulario({ ...formulario, unidad_medida: event.target.value })}
                  type="text"
                  value={formulario.unidad_medida}
                />
              </div>

              <div className="med-col-2">
                <label className="admin-form-label" htmlFor="med-proveedor">
                  Proveedor/Familiar
                </label>
                <input
                  className="admin-form-field"
                  id="med-proveedor"
                  onChange={(event) => setFormulario({ ...formulario, proveedor_o_familiar: event.target.value })}
                  type="text"
                  value={formulario.proveedor_o_familiar}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-fecha-ingreso">
                  Fecha ingreso
                </label>
                <input
                  className="admin-form-field"
                  id="med-fecha-ingreso"
                  onChange={(event) => setFormulario({ ...formulario, fecha_ingreso: event.target.value })}
                  type="date"
                  value={formulario.fecha_ingreso}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-fecha-vencimiento">
                  Fecha vencimiento
                </label>
                <input
                  className="admin-form-field"
                  id="med-fecha-vencimiento"
                  onChange={(event) => setFormulario({ ...formulario, fecha_vencimiento: event.target.value || null })}
                  type="date"
                  value={formulario.fecha_vencimiento ?? ''}
                />
              </div>

              <div className="med-col-1">
                <label className="admin-form-label" htmlFor="med-lote">
                  Lote
                </label>
                <input
                  className="admin-form-field"
                  id="med-lote"
                  onChange={(event) => setFormulario({ ...formulario, lote: event.target.value })}
                  type="text"
                  value={formulario.lote ?? ''}
                />
              </div>

              <div className="med-form-col-full">
                <label className="admin-form-label" htmlFor="med-observaciones">
                  Observaciones
                </label>
                <textarea
                  className="admin-form-field med-textarea"
                  id="med-observaciones"
                  onChange={(event) => setFormulario({ ...formulario, observaciones: event.target.value })}
                  rows={3}
                  value={formulario.observaciones ?? ''}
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
