import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useRoleAccess } from '../../auth/useRoleAccess'
import {
  getAdministraciones,
  type AdministracionMedicacion,
} from '../../services/administracionesMedicacionService'
import { getEventos, type Evento } from '../../services/eventosService'
import { getHistoriasClinicas, type HistoriaClinica } from '../../services/historiasClinicasService'
import { getMedicaciones, type MedicacionPaciente } from '../../services/medicacionesService'
import { getPacientes, type Paciente } from '../../services/pacientesService'
import { getRecetas, type RecetaPaciente } from '../../services/recetasService'
import { getTodayDateYmd } from '../../utils/date'

type DashboardKpis = {
  pacientesActivos: number
  medicacionesActivas: number
  eventosCriticosHoy: number
  historiasActualizadasSemana: number
}

type DashboardBarPoint = {
  label: string
  value: number
  color: string
}

type DashboardTrendPoint = {
  label: string
  value: number
}

type DashboardAlert = {
  title: string
  detail: string
  to: string
  tone: 'critical' | 'warning' | 'info'
}

type DashboardActivityItem = {
  title: string
  detail: string
  to: string
  timestamp: number
}

type DashboardQuickAction = {
  to: string
  title: string
  description: string
  cta: string
}

function ymdToDate(ymd: string) {
  const [yearText, monthText, dayText] = ymd.split('-')
  return new Date(Number(yearText), Number(monthText) - 1, Number(dayText))
}

function dateToYmd(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(base: Date, days: number) {
  const copy = new Date(base)
  copy.setDate(copy.getDate() + days)
  return copy
}

function getLastDays(referenceYmd: string, amount: number) {
  const baseDate = ymdToDate(referenceYmd)

  return Array.from({ length: amount }, (_, index) => {
    const offset = index - (amount - 1)
    return dateToYmd(addDays(baseDate, offset))
  })
}

function getShortDayLabel(ymd: string) {
  const date = ymdToDate(ymd)
  const dayName = date
    .toLocaleDateString('es-PE', { weekday: 'short' })
    .replace('.', '')
    .toUpperCase()
  return `${dayName} ${String(date.getDate()).padStart(2, '0')}`
}

function toList<T>(value: unknown): T[] {
  if (Array.isArray(value)) {
    return value as T[]
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>

    if (Array.isArray(record.data)) {
      return record.data as T[]
    }

    if (record.data && typeof record.data === 'object') {
      const nested = record.data as Record<string, unknown>

      if (Array.isArray(nested.results)) {
        return nested.results as T[]
      }
    }

    if (Array.isArray(record.results)) {
      return record.results as T[]
    }
  }

  return []
}

function parseDateValue(value?: string | null) {
  if (!value) {
    return null
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return ymdToDate(value)
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function formatDateTimeLabel(value?: string | null) {
  const parsed = parseDateValue(value)

  if (!parsed) {
    return 'Sin fecha'
  }

  return parsed.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildPatientName(patient?: Paciente) {
  if (!patient) {
    return 'Paciente sin referencia'
  }

  const fullName = `${patient.nombres} ${patient.apellidos}`.trim()
  return fullName || `Paciente #${patient.id_paciente ?? '-'}`
}

function getDateDiffInDays(left: Date, right: Date) {
  const leftStart = new Date(left.getFullYear(), left.getMonth(), left.getDate())
  const rightStart = new Date(right.getFullYear(), right.getMonth(), right.getDate())
  return Math.round((leftStart.getTime() - rightStart.getTime()) / 86400000)
}

function isPacienteActivo(paciente: Paciente) {
  return paciente.estado_paciente !== 'INACTIVO' && paciente.estado_paciente !== 'FALLECIDO'
}

function isMedicacionActiva(medicacion: MedicacionPaciente, todayYmd: string) {
  return !medicacion.fecha_vencimiento || medicacion.fecha_vencimiento >= todayYmd
}

export function AdminDashboardPage() {
  const { canAccessRoute } = useRoleAccess()
  const [kpis, setKpis] = useState<DashboardKpis>({
    pacientesActivos: 0,
    medicacionesActivas: 0,
    eventosCriticosHoy: 0,
    historiasActualizadasSemana: 0,
  })
  const [patientStatusBars, setPatientStatusBars] = useState<DashboardBarPoint[]>([])
  const [weeklyTrend, setWeeklyTrend] = useState<DashboardTrendPoint[]>([])
  const [alerts, setAlerts] = useState<DashboardAlert[]>([])
  const [recentActivity, setRecentActivity] = useState<DashboardActivityItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const quickActions: DashboardQuickAction[] = [
    canAccessRoute('pacientes')
      ? {
          to: '/gestion/pacientes',
          title: 'Pacientes',
          description: 'Gestiona ingresos, estados y fichas de residentes.',
          cta: 'Abrir pacientes',
        }
      : null,
    canAccessRoute('eventos')
      ? {
          to: '/gestion/eventos',
          title: 'Eventos e incidentes',
          description: 'Revisa incidentes recientes y registra nuevos eventos críticos.',
          cta: 'Ver eventos',
        }
      : null,
    canAccessRoute('medicaciones')
      ? {
          to: '/gestion/medicaciones',
          title: 'Medicaciones',
          description: 'Controla stock, vigencias y medicamentos por paciente.',
          cta: 'Abrir medicaciones',
        }
      : null,
    canAccessRoute('reportes')
      ? {
          to: '/gestion/reportes',
          title: 'Reportes',
          description: 'Descarga reportes .xlsx de los módulos principales del sistema.',
          cta: 'Ir a reportes',
        }
      : null,
  ].filter((item): item is DashboardQuickAction => Boolean(item))

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const todayYmd = getTodayDateYmd()
      const weekDays = getLastDays(todayYmd, 7)

      const [pacientesResponse, historiasResponse, eventosResponse, medicacionesResponse, administracionesResponse, recetasResponse] = await Promise.all([
        getPacientes(),
        getHistoriasClinicas(),
        getEventos(),
        getMedicaciones(),
        getAdministraciones(),
        getRecetas(),
      ])

      const pacientes = toList<Paciente>(pacientesResponse)
      const historias = toList<HistoriaClinica>(historiasResponse)
      const eventos = toList<Evento>(eventosResponse)
      const medicaciones = toList<MedicacionPaciente>(medicacionesResponse)
      const administraciones = toList<AdministracionMedicacion>(administracionesResponse)
      const recetas = toList<RecetaPaciente>(recetasResponse)
      const todayDate = ymdToDate(todayYmd)

      const pacientesById = new Map<number, Paciente>(
        pacientes
          .filter((item): item is Paciente & { id_paciente: number } => typeof item.id_paciente === 'number')
          .map((item) => [item.id_paciente, item]),
      )

      setKpis({
        pacientesActivos: pacientes.filter(isPacienteActivo).length,
        medicacionesActivas: medicaciones.filter((item) => isMedicacionActiva(item, todayYmd)).length,
        eventosCriticosHoy: eventos.filter((item) => item.gravedad === 'Alta' && item.fecha_evento === todayYmd).length,
        historiasActualizadasSemana: historias.filter((item) => {
          const referenceDate = parseDateValue(item.fecha_actualizacion ?? item.fecha_creacion)
          return referenceDate ? getDateDiffInDays(todayDate, referenceDate) <= 6 : false
        }).length,
      })

      const patientStateConfig: Array<{ label: string; states: Paciente['estado_paciente'][]; color: string }> = [
        { label: 'Activos', states: ['ACTIVO', 'REGISTRADO'], color: '#14b8a6' },
        { label: 'Tratamiento', states: ['EN_TRATAMIENTO'], color: '#f59e0b' },
        { label: 'Hospitalizados', states: ['HOSPITALIZADO'], color: '#ef4444' },
        { label: 'Alta médica', states: ['ALTA_MEDICA', 'REFERIDO'], color: '#3b82f6' },
      ]

      setPatientStatusBars(
        patientStateConfig
          .map((config) => ({
            label: config.label,
            color: config.color,
            value: pacientes.filter((item) => config.states.includes(item.estado_paciente)).length,
          }))
          .filter((item) => item.value > 0),
      )

      setWeeklyTrend(
        weekDays.map((ymd) => ({
          label: getShortDayLabel(ymd),
          value: eventos.filter((item) => item.fecha_evento === ymd).length,
        })),
      )

      setAlerts(
        [
          ...eventos
            .filter((item) => item.gravedad === 'Alta' && item.fecha_evento === todayYmd)
            .sort((left, right) => right.hora_evento.localeCompare(left.hora_evento))
            .slice(0, 2)
            .map((item) => ({
              title: `Evento crítico: ${item.tipo_evento}`,
              detail: `${buildPatientName(pacientesById.get(item.id_paciente))} • ${item.hora_evento.slice(0, 5)}`,
              to: '/gestion/eventos',
              tone: 'critical' as const,
            })),
          ...administraciones
            .filter((item) => item.fecha_hora_programada.slice(0, 10) === todayYmd && item.estado !== 'Entregado')
            .sort((left, right) => left.fecha_hora_programada.localeCompare(right.fecha_hora_programada))
            .slice(0, 2)
            .map((item) => ({
              title: `Administración ${item.estado.toLowerCase()}`,
              detail: `${formatDateTimeLabel(item.fecha_hora_programada)} • dosis ${item.cantidad_administrada}`,
              to: '/gestion/administraciones',
              tone: 'warning' as const,
            })),
          ...recetas
            .filter((item) => item.estado === 'Activa')
            .filter((item) => {
              const expiryDate = parseDateValue(item.fecha_vencimiento)
              return expiryDate ? getDateDiffInDays(expiryDate, todayDate) >= 0 && getDateDiffInDays(expiryDate, todayDate) <= 7 : false
            })
            .sort((left, right) => left.fecha_vencimiento.localeCompare(right.fecha_vencimiento))
            .slice(0, 2)
            .map((item) => ({
              title: 'Receta próxima a vencer',
              detail: `${buildPatientName(pacientesById.get(item.id_paciente))} • vence ${item.fecha_vencimiento}`,
              to: '/gestion/recetas',
              tone: 'info' as const,
            })),
        ].slice(0, 6),
      )

      setRecentActivity(
        [
          ...eventos.map((item) => ({
            title: `Evento ${item.tipo_evento}`,
            detail: `${buildPatientName(pacientesById.get(item.id_paciente))} • ${item.gravedad} • ${item.fecha_evento}`,
            to: '/gestion/eventos',
            timestamp: new Date(`${item.fecha_evento}T${item.hora_evento}`).getTime(),
          })),
          ...historias.map((item) => ({
            title: 'Historia clínica actualizada',
            detail: `${buildPatientName(pacientesById.get(item.id_paciente))} • ${formatDateTimeLabel(item.fecha_actualizacion ?? item.fecha_creacion)}`,
            to: '/gestion/historias-clinicas',
            timestamp: parseDateValue(item.fecha_actualizacion ?? item.fecha_creacion)?.getTime() ?? 0,
          })),
          ...recetas.map((item) => ({
            title: `Receta ${item.estado.toLowerCase()}`,
            detail: `${buildPatientName(pacientesById.get(item.id_paciente))} • prescripción ${item.fecha_prescripcion}`,
            to: '/gestion/recetas',
            timestamp: parseDateValue(item.fecha_prescripcion)?.getTime() ?? 0,
          })),
        ]
          .sort((left, right) => right.timestamp - left.timestamp)
          .slice(0, 8),
      )
    } catch (requestError) {
      if (axios.isAxiosError<{ detail?: string }>(requestError)) {
        setError(requestError.response?.data?.detail || 'No se pudo cargar el panel principal.')
      } else {
        setError('No se pudo cargar el panel principal.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  return (
    <section className="admin-page">
      <article className="admin-panel dashboard-hero">
        <div>
          <p className="dashboard-hero__eyebrow">Centro de control</p>
          <h2>Panel principal</h2>
          <p className="dashboard-hero__description">
            Una vista rápida del estado clínico y operativo del centro para tomar decisiones sin recorrer cada módulo.
          </p>
        </div>

        <div className="dashboard-hero__actions">
          <button className="admin-header__logout" onClick={() => void loadDashboard()} type="button">
            Actualizar panel
          </button>
          {canAccessRoute('reportes') && (
            <Link className="admin-primary-btn" to="/gestion/reportes">
              Ver reportes
            </Link>
          )}
        </div>
      </article>

      {isLoading && <article className="admin-panel">Cargando panel principal...</article>}

      {!isLoading && error && (
        <article className="admin-panel">
          <p className="login-error">{error}</p>
          <button className="admin-header__logout" onClick={() => void loadDashboard()} type="button">
            Reintentar
          </button>
        </article>
      )}

      {!isLoading && !error && (
        <>
          <div className="dashboard-kpi-grid">
            <article className="dashboard-kpi-card">
              <span>Pacientes activos</span>
              <strong>{kpis.pacientesActivos}</strong>
              <p>Residentes con seguimiento operativo actual.</p>
            </article>
            <article className="dashboard-kpi-card">
              <span>Medicaciones activas</span>
              <strong>{kpis.medicacionesActivas}</strong>
              <p>Tratamientos vigentes con disponibilidad registrada.</p>
            </article>
            <article className="dashboard-kpi-card dashboard-kpi-card--critical">
              <span>Eventos críticos hoy</span>
              <strong>{kpis.eventosCriticosHoy}</strong>
              <p>Incidentes de gravedad alta registrados en la jornada.</p>
            </article>
            <article className="dashboard-kpi-card">
              <span>Historias actualizadas</span>
              <strong>{kpis.historiasActualizadasSemana}</strong>
              <p>Historias clínicas con movimiento durante la semana.</p>
            </article>
          </div>

          <div className="dashboard-actions-grid">
            {quickActions.map((action) => (
              <article className="admin-panel dashboard-action-card" key={action.to}>
                <h3>{action.title}</h3>
                <p>{action.description}</p>
                <Link className="admin-primary-btn" to={action.to}>
                  {action.cta}
                </Link>
              </article>
            ))}
          </div>

          <div className="dashboard-chart-grid">
            <article className="admin-panel dashboard-chart-card dashboard-chart-card--wide">
              <h3>Tendencia semanal de eventos</h3>
              <p className="dashboard-chart-card__description">
                Mide la carga reciente de incidencias para detectar días con mayor presión operativa.
              </p>
              <div className="dashboard-chart-wrap">
                <ResponsiveContainer width="100%" height={270}>
                  <LineChart data={weeklyTrend} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                    <CartesianGrid stroke="#d8e2ee" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      dataKey="value"
                      dot={{ fill: '#10b8c7', r: 4 }}
                      stroke="#10b8c7"
                      strokeWidth={3}
                      type="monotone"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="admin-panel dashboard-chart-card">
              <h3>Distribución de pacientes</h3>
              <p className="dashboard-chart-card__description">Estados principales de atención y seguimiento.</p>
              <div className="dashboard-chart-wrap">
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart data={patientStatusBars} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                    <CartesianGrid stroke="#d8e2ee" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                      {patientStatusBars.map((item) => (
                        <Cell fill={item.color} key={item.label} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="admin-panel dashboard-feed-card">
              <div className="dashboard-feed-card__header">
                <h3>Alertas accionables</h3>
                <span>Prioridad del día</span>
              </div>

              {alerts.length === 0 ? (
                <p>No hay alertas críticas ni pendientes urgentes por ahora.</p>
              ) : (
                <ul className="dashboard-alert-list">
                  {alerts.map((alert) => (
                    <li className={`dashboard-alert-list__item is-${alert.tone}`} key={`${alert.title}-${alert.detail}`}>
                      <div>
                        <strong>{alert.title}</strong>
                        <p>{alert.detail}</p>
                      </div>
                      <Link to={alert.to}>Abrir</Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            <article className="admin-panel dashboard-feed-card dashboard-feed-card--wide">
              <div className="dashboard-feed-card__header">
                <h3>Actividad reciente</h3>
                <span>Últimos movimientos</span>
              </div>

              {recentActivity.length === 0 ? (
                <p>Todavía no hay actividad reciente para mostrar.</p>
              ) : (
                <ul className="dashboard-activity-list">
                  {recentActivity.map((item) => (
                    <li key={`${item.title}-${item.timestamp}`}>
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                      </div>
                      <Link to={item.to}>Ver módulo</Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>
        </>
      )}
    </section>
  )
}
