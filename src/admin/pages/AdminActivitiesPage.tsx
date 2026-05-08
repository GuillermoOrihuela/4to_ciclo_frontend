import { useEffect, useState } from 'react'
import axios from 'axios'
import { listHorarios, readHorariosCache, type HorarioListItem } from '../../services/horariosService'
import { formatDateYmd, getTodayDateYmd } from '../../utils/date'

export function AdminActivitiesPage() {
  const [horarios, setHorarios] = useState<HorarioListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadHorarios = async (options?: { forceRefresh?: boolean; background?: boolean }) => {
    if (!options?.background) {
      setIsLoading(true)
      setError('')
    }

    try {
      const data = await listHorarios({ fecha: getTodayDateYmd() }, { forceRefresh: options?.forceRefresh })
      setHorarios(data)
    } catch (requestError) {
      if (!options?.background) {
        if (axios.isAxiosError<{ detail?: string }>(requestError)) {
          setError(requestError.response?.data?.detail || 'No se pudo cargar la agenda del dia.')
        } else {
          setError('No se pudo cargar la agenda del dia.')
        }
      }
    } finally {
      if (!options?.background) {
        setIsLoading(false)
      }
    }
  }

  useEffect(() => {
    const today = getTodayDateYmd()
    const cached = readHorariosCache({ fecha: today })

    if (cached) {
      setHorarios(cached)
      setIsLoading(false)
      void loadHorarios({ forceRefresh: true, background: true })
      return
    }

    void loadHorarios()
  }, [])

  return (
    <section className="admin-page">
      <h2>Agenda de horarios ({formatDateYmd(getTodayDateYmd())})</h2>

      {isLoading && <article className="admin-panel">Cargando agenda...</article>}

      {!isLoading && error && (
        <article className="admin-panel">
          <p className="login-error">{error}</p>
          <button className="admin-header__logout" onClick={() => void loadHorarios({ forceRefresh: true })} type="button">
            Reintentar
          </button>
        </article>
      )}

      {!isLoading && !error && horarios.length === 0 && (
        <article className="admin-panel">No hay horarios registrados para hoy.</article>
      )}

      {!isLoading && !error && horarios.length > 0 && (
        <div className="admin-activity-list">
          {horarios.map((item) => (
            <article className="admin-panel" key={item.id}>
              <h3>{item.usuarioNombre}</h3>
              <p>
                <strong>Tipo:</strong> {item.tipo}
              </p>
              <p>
                <strong>Horario:</strong> {item.horario}
              </p>
              <p>
                <strong>Horas trabajadas:</strong> {item.horasTrabajadas}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
