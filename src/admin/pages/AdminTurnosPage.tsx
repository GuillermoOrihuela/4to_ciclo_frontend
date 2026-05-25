import { useEffect, useState } from 'react'
import {
  clearTurnosCache,
  listTurnos,
  readTurnosCache,
  writeTurnosCache,
  type TurnoFormData,
  type TurnoListItem,
} from '../../services/turnosService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import './style.css/AdminTurnosPage.css'
import '../components/RelacionModal.css'

const FORM_VACIO: TurnoFormData = {
  nombre: '',
  hora_inicio: '',
  hora_fin: '',
}

function toMinutes(time: string) {
  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null
  }

  return hours * 60 + minutes
}

function isOvernightRange(horaInicio: string, horaFin: string) {
  const inicio = toMinutes(horaInicio)
  const fin = toMinutes(horaFin)

  if (inicio === null || fin === null) {
    return false
  }

  return fin <= inicio
}


export function AdminTurnosPage() {
      const { can } = useRoleAccess()
      // Guardar turno (crear o editar)
      const guardar = async () => {
        if ((editandoId === null && !can('turnos.create')) || (editandoId !== null && !can('turnos.edit'))) {
          setFormError('No tienes permisos para guardar turnos.')
          return
        }

        if (!formulario.nombre || !formulario.hora_inicio || !formulario.hora_fin) {
          setFormError('Completa todos los campos.')
          return
        }
        setGuardando(true)
        setFormError('')
        try {
          let actualizado: TurnoListItem | null = null
          if (editandoId !== null) {
            // Editar
            actualizado = await (await import('../../services/turnosService')).updateTurno(editandoId, formulario)
            if (actualizado) {
              setTurnos(turnos.map((t) => (t.id === editandoId ? actualizado! : t)))
            } else {
              await cargarTurnos({ forceRefresh: true })
            }
          } else {
            // Crear
            const creado = await (await import('../../services/turnosService')).createTurno(formulario)
            if (creado) {
              setTurnos([creado, ...turnos])
            } else {
              await cargarTurnos({ forceRefresh: true })
            }
          }
          cerrarFormulario()
        } catch {
          setFormError('No se pudo guardar el turno.')
        } finally {
          setGuardando(false)
        }
      }

      // Eliminar turno
      const eliminar = async (id: number | string) => {
        if (!can('turnos.delete')) {
          return
        }

        if (!window.confirm('¿Eliminar este turno?')) return
        setGuardando(true)
        try {
          await (await import('../../services/turnosService')).deleteTurno(id)
          setTurnos(turnos.filter((t) => t.id !== id))
        } catch {
          setFeedback({ type: 'error', message: 'No se pudo eliminar el turno.' })
        } finally {
          setGuardando(false)
        }
      }
    // Abre el modal para crear un nuevo turno
    const abrirCrear = () => {
      if (!can('turnos.create')) {
        return
      }

      setFormulario(FORM_VACIO)
      setEditandoId(null)
      setFormError('')
      setMostrarFormulario(true)
    }

    // Abre el modal para editar un turno existente
    const abrirEditar = (turno: TurnoListItem) => {
      if (!can('turnos.edit')) {
        return
      }

      setFormulario({
        nombre: turno.nombre,
        hora_inicio: turno.horaInicio,
        hora_fin: turno.horaFin,
      })
      setEditandoId(turno.id)
      setFormError('')
      setMostrarFormulario(true)
    }

    // Cierra el modal
    const cerrarFormulario = () => {
      setMostrarFormulario(false)
      setEditandoId(null)
      setFormError('')
    }

    // Carga los turnos desde el servicio
    const cargarTurnos = async (options?: { forceRefresh?: boolean }) => {
      setIsLoading(true)
      setFetchError('')
      try {
        const data = await listTurnos(options)
        setTurnos(data)
        writeTurnosCache(data)
      } catch {
        setFetchError('No se pudo cargar la lista de turnos.')
      } finally {
        setIsLoading(false)
      }
    }

    // Cargar turnos al montar el componente
    useEffect(() => {
      const cached = readTurnosCache()
      if (cached) {
        setTurnos(cached)
        setIsLoading(false)
        void cargarTurnos({ forceRefresh: true })
        return
      }
      void cargarTurnos()
    }, [])
  const [turnos, setTurnos] = useState<TurnoListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const [formulario, setFormulario] = useState<TurnoFormData>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | string | null>(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [formError, setFormError] = useState('')


  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Turnos</h2>
        {can('turnos.create') && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            + Nuevo turno
          </button>
        )}
      </div>

      {mostrarFormulario && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar turno' : 'Nuevo turno'}</h3>
            <div className="admin-form-grid" style={{gridTemplateColumns: '1fr 1fr', gap: '16px'}}>
              <div style={{gridColumn: '1 / 3'}}>
                <label className="admin-form-label" htmlFor="turno-nombre">Nombre del turno</label>
                <input
                  id="turno-nombre"
                  maxLength={100}
                  onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
                  placeholder="Ej. Turno especial fin de semana"
                  className="admin-form-field"
                  type="text"
                  value={formulario.nombre}
                />
                <p className="schedule-helper-text admin-form-helper-topless">{formulario.nombre.length}/100</p>
              </div>
              <div>
                <label className="admin-form-label" htmlFor="turno-inicio">Hora inicio (HH:MM)</label>
                <input
                  id="turno-inicio"
                  onChange={(e) => setFormulario({ ...formulario, hora_inicio: e.target.value })}
                  placeholder="08:00"
                  className="admin-form-field"
                  type="time"
                  value={formulario.hora_inicio}
                />
              </div>
              <div>
                <label className="admin-form-label" htmlFor="turno-fin">Hora fin (HH:MM)</label>
                <input
                  id="turno-fin"
                  onChange={(e) => setFormulario({ ...formulario, hora_fin: e.target.value })}
                  placeholder="16:00"
                  className="admin-form-field"
                  type="time"
                  value={formulario.hora_fin}
                />
              </div>
              <div style={{gridColumn: '1 / 3'}}>
                {formulario.hora_inicio && formulario.hora_fin && isOvernightRange(formulario.hora_inicio, formulario.hora_fin) && (
                  <p className="schedule-helper-text">Este turno termina al dia siguiente (+1 dia).</p>
                )}
                {formError && <p className="login-error">{formError}</p>}
                <div className="admin-actions-row">
                  {(editandoId === null ? can('turnos.create') : can('turnos.edit')) && (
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
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <article className="admin-panel">
        {feedback && (
          <div
            className={
              feedback.type === 'error'
                ? 'admin-feedback-banner admin-feedback-banner--error'
                : 'admin-feedback-banner admin-feedback-banner--success'
            }
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            <p>{feedback.message}</p>
            <button
              aria-label="Cerrar mensaje"
              className="admin-feedback-banner__close"
              onClick={() => setFeedback(null)}
              type="button"
            >
              Cerrar
            </button>
          </div>
        )}

        {isLoading && <p>Cargando turnos...</p>}

        {!isLoading && fetchError && (
          <>
            <p className="login-error">{fetchError}</p>
            <button
              className="admin-header__logout"
              onClick={() => {
                clearTurnosCache()
                void cargarTurnos({ forceRefresh: true })
              }}
              type="button"
            >
              Reintentar
            </button>
          </>
        )}

        {!isLoading && !fetchError && turnos.length === 0 && <p>No hay turnos configurados.</p>}

        {!isLoading && !fetchError && turnos.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Turno</th>
                <th>Hora inicio</th>
                <th>Hora fin</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((turno) => (
                <tr key={turno.id}>
                  <td>{turno.nombre}</td>
                  <td>{turno.horaInicio}</td>
                  <td>
                    {turno.horaFin}
                    {turno.horaInicio !== '--:--' &&
                    turno.horaFin !== '--:--' &&
                    isOvernightRange(turno.horaInicio, turno.horaFin)
                      ? ' (+1 dia)'
                      : ''}
                  </td>
                  <td className="admin-table-actions">
                    {can('turnos.edit') && (
                      <button className="admin-header__logout" onClick={() => abrirEditar(turno)} type="button">
                        Editar
                      </button>
                    )}
                    {can('turnos.delete') && (
                      <button
                        onClick={() => void eliminar(turno.id)}
                        className="admin-danger-btn"
                        type="button"
                      >
                        Eliminar
                      </button>
                    )}
                    {!can('turnos.edit') && !can('turnos.delete') && <span>Sin acciones</span>}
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
