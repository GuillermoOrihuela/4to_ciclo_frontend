import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { listHorarios, readHorariosCache } from '../../services/horariosService'
import { listTurnos, readTurnosCache } from '../../services/turnosService'
import { listUsuarios, readUsuariosCache } from '../../services/usuariosService'
import { getTodayDateYmd } from '../../utils/date'

type DashboardKpis = {
  usuariosActivos: number
  usuariosTotales: number
  turnosConfigurados: number
  horariosHoy: number
}

type DashboardDonutPoint = {
  name: string
  value: number
  color: string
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

export function AdminDashboardPage() {
  const [kpis, setKpis] = useState<DashboardKpis>({
    usuariosActivos: 0,
    usuariosTotales: 0,
    turnosConfigurados: 0,
    horariosHoy: 0,
  })
  const [statusDonut, setStatusDonut] = useState<DashboardDonutPoint[]>([])
  const [overviewBars, setOverviewBars] = useState<DashboardBarPoint[]>([])
  const [weeklyTrend, setWeeklyTrend] = useState<DashboardTrendPoint[]>([])
  const [alerts, setAlerts] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const applyDashboardData = useCallback(
    (
    usuarios: Awaited<ReturnType<typeof listUsuarios>>,
    turnos: Awaited<ReturnType<typeof listTurnos>>,
    weekDays: string[],
    horariosByDay: Map<string, Awaited<ReturnType<typeof listHorarios>>>,
  ) => {
    const todayYmd = weekDays[weekDays.length - 1] ?? getTodayDateYmd()
    const horariosHoy = horariosByDay.get(todayYmd) ?? []
    const activos = usuarios.filter((item) => item.estado.toLowerCase() === 'activo').length
    const inactivos = Math.max(usuarios.length - activos, 0)

    setKpis({
      usuariosActivos: activos,
      usuariosTotales: usuarios.length,
      turnosConfigurados: turnos.length,
      horariosHoy: horariosHoy.length,
    })

    setStatusDonut([
      { name: 'Activos', value: activos, color: '#2f7bdc' },
      { name: 'Inactivos', value: inactivos, color: '#b8c7d9' },
    ])

    setOverviewBars([
      { label: 'Activos', value: activos, color: '#2f7bdc' },
      { label: 'Usuarios', value: usuarios.length, color: '#4ea5d9' },
      { label: 'Turnos', value: turnos.length, color: '#24a36b' },
      { label: 'Hoy', value: horariosHoy.length, color: '#f28c38' },
    ])

    setWeeklyTrend(
      weekDays.map((ymd) => ({
        label: getShortDayLabel(ymd),
        value: (horariosByDay.get(ymd) ?? []).length,
      })),
    )

    setAlerts(horariosHoy.slice(0, 4).map((item) => `${item.usuarioNombre}: ${item.horario} (${item.tipo})`))
    },
    [],
  )

  const loadDashboard = useCallback(async (options?: { forceRefresh?: boolean; background?: boolean }) => {
    if (!options?.background) {
      setIsLoading(true)
      setError('')
    }

    try {
      const hoy = getTodayDateYmd()
      const weekDays = getLastDays(hoy, 7)

      const [usuarios, turnos, ...horariosSemana] = await Promise.all([
        listUsuarios({ forceRefresh: options?.forceRefresh }),
        listTurnos({ forceRefresh: options?.forceRefresh }),
        ...weekDays.map((ymd) => listHorarios({ fecha: ymd }, { forceRefresh: options?.forceRefresh })),
      ])

      const horariosByDay = new Map<string, Awaited<ReturnType<typeof listHorarios>>>(
        weekDays.map((ymd, index) => [ymd, horariosSemana[index] ?? []]),
      )

      applyDashboardData(usuarios, turnos, weekDays, horariosByDay)
    } catch (requestError) {
      if (!options?.background) {
        if (axios.isAxiosError<{ detail?: string }>(requestError)) {
          setError(requestError.response?.data?.detail || 'No se pudo cargar el resumen general.')
        } else {
          setError('No se pudo cargar el resumen general.')
        }
      }
    } finally {
      if (!options?.background) {
        setIsLoading(false)
      }
    }
  }, [applyDashboardData])

  useEffect(() => {
    const hoy = getTodayDateYmd()
    const weekDays = getLastDays(hoy, 7)
    const usuariosCache = readUsuariosCache()
    const turnosCache = readTurnosCache()
    const horariosCacheByDay = weekDays.map((ymd) => readHorariosCache({ fecha: ymd }))
    const hasWeekCache = horariosCacheByDay.every((value) => Array.isArray(value))

    if (usuariosCache && turnosCache && hasWeekCache) {
      const horariosByDay = new Map<string, Awaited<ReturnType<typeof listHorarios>>>(
        weekDays.map((ymd, index) => [ymd, horariosCacheByDay[index] ?? []]),
      )

      applyDashboardData(usuariosCache, turnosCache, weekDays, horariosByDay)
      setIsLoading(false)
      void loadDashboard({ forceRefresh: true, background: true })
      return
    }

    void loadDashboard()
  }, [applyDashboardData, loadDashboard])

  return (
    <section className="admin-page">
      <h2>Resumen general</h2>

      {isLoading && <article className="admin-panel">Cargando resumen...</article>}

      {!isLoading && error && (
        <article className="admin-panel">
          <p className="login-error">{error}</p>
          <button className="admin-header__logout" onClick={() => void loadDashboard({ forceRefresh: true })} type="button">
            Reintentar
          </button>
        </article>
      )}

      {!isLoading && !error && (
        <>
          <div className="dashboard-kpi-grid">
            <article className="dashboard-kpi-card">
              <span>Usuarios activos</span>
              <strong>{kpis.usuariosActivos}</strong>
            </article>
            <article className="dashboard-kpi-card">
              <span>Usuarios totales</span>
              <strong>{kpis.usuariosTotales}</strong>
            </article>
            <article className="dashboard-kpi-card">
              <span>Turnos configurados</span>
              <strong>{kpis.turnosConfigurados}</strong>
            </article>
            <article className="dashboard-kpi-card">
              <span>Horarios de hoy</span>
              <strong>{kpis.horariosHoy}</strong>
            </article>
          </div>

          <div className="dashboard-chart-grid">
            <article className="admin-panel dashboard-chart-card">
              <h3>Estado de usuarios</h3>
              <div className="dashboard-chart-wrap">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={statusDonut} dataKey="value" innerRadius={65} outerRadius={92} paddingAngle={2}>
                      {statusDonut.map((entry) => (
                        <Cell fill={entry.color} key={entry.name} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="admin-panel dashboard-chart-card">
              <h3>Resumen unificado</h3>
              <div className="dashboard-chart-wrap">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={overviewBars} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                    <CartesianGrid stroke="#d8e2ee" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {overviewBars.map((item) => (
                        <Cell fill={item.color} key={item.label} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="admin-panel dashboard-chart-card dashboard-chart-card--wide">
              <h3>Tendencia semanal de horarios</h3>
              <div className="dashboard-chart-wrap">
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={weeklyTrend} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                    <CartesianGrid stroke="#d8e2ee" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#4c637c', fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      dataKey="value"
                      dot={{ fill: '#2f7bdc', r: 4 }}
                      stroke="#2f7bdc"
                      strokeWidth={3}
                      type="monotone"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="admin-panel dashboard-chart-card">
              <h3>Horarios recientes</h3>
              {alerts.length === 0 ? (
                <p>No hay registros para mostrar hoy.</p>
              ) : (
                <ul className="dashboard-alert-list">
                  {alerts.map((alert) => (
                    <li key={alert}>{alert}</li>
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
