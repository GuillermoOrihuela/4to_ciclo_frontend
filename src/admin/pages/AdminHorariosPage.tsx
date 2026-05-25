import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react'
import axios from 'axios'
import {
  clearHorariosCache,
  createHorario,
  deleteHorario,
  listHorarios,
  readHorariosCache,
  updateHorario,
  writeHorariosCache,
  type HorarioFormData,
  type HorarioListItem,
  type TipoHorario,
} from '../../services/horariosService'
import { listTurnos, readTurnosCache, type TurnoListItem } from '../../services/turnosService'
import { listUsuarios, readUsuariosCache, type UsuarioListItem } from '../../services/usuariosService'
import { useRoleAccess } from '../../auth/useRoleAccess'
import { formatDateYmd, getTodayDateYmd } from '../../utils/date'
import '../components/RelacionModal.css'

const DIA_LABELS = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'] as const
const HORA_INICIO = 0
const HORA_FIN = 23
const MINUTES_PER_DAY = 24 * 60
const OVERLAP_ERROR_MESSAGE = 'El usuario ya tiene un horario asignado en ese rango de horas para esta fecha.'
const USER_EVENT_PALETTE = [
  { start: '#ff6b6b', end: '#f06595', border: '#ffd6de' },
  { start: '#4dabf7', end: '#3b82f6', border: '#cfe8ff' },
  { start: '#22b8cf', end: '#12b886', border: '#ccfbf1' },
  { start: '#f59f00', end: '#f76707', border: '#ffe8cc' },
  { start: '#9775fa', end: '#7950f2', border: '#e5dbff' },
  { start: '#40c057', end: '#2f9e44', border: '#d3f9d8' },
  { start: '#fa5252', end: '#e03131', border: '#ffc9c9' },
  { start: '#15aabf', end: '#1098ad', border: '#c5f6fa' },
] as const

type DragMode = 'move' | 'resize-start' | 'resize-end'
type ViewMode = 'dia' | 'semana' | 'mes'

type CalendarDay = {
  ymd: string
  dayLabel: (typeof DIA_LABELS)[number]
  dayNumber: number
  isToday: boolean
  inCurrentMonth: boolean
}

type SlotSegment = {
  item: HorarioListItem
  isStart: boolean
  isEnd: boolean
}

const FORM_VACIO: HorarioFormData = {
  usuario: 0,
  fecha: getTodayDateYmd(),
  tipo: 'horas',
  turno: undefined,
  hora_inicio: '',
  hora_fin: '',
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

function getWeekDays(referenceYmd: string) {
  const referenceDate = ymdToDate(referenceYmd)
  const startOfWeek = addDays(referenceDate, -referenceDate.getDay())

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(startOfWeek, index)
    const ymd = dateToYmd(date)
    return {
      ymd,
      dayLabel: DIA_LABELS[date.getDay()],
      dayNumber: date.getDate(),
      isToday: ymd === getTodayDateYmd(),
      inCurrentMonth: true,
    }
  })
}

function getSingleDay(referenceYmd: string): CalendarDay[] {
  const date = ymdToDate(referenceYmd)
  const ymd = dateToYmd(date)
  return [
    {
      ymd,
      dayLabel: DIA_LABELS[date.getDay()],
      dayNumber: date.getDate(),
      isToday: ymd === getTodayDateYmd(),
      inCurrentMonth: true,
    },
  ]
}

function getMonthGridDays(referenceYmd: string): CalendarDay[] {
  const referenceDate = ymdToDate(referenceYmd)
  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth()
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0)

  const gridStart = addDays(monthStart, -monthStart.getDay())
  const gridEnd = addDays(monthEnd, 6 - monthEnd.getDay())
  const days: CalendarDay[] = []

  for (let current = new Date(gridStart); current <= gridEnd; current = addDays(current, 1)) {
    const ymd = dateToYmd(current)
    days.push({
      ymd,
      dayLabel: DIA_LABELS[current.getDay()],
      dayNumber: current.getDate(),
      isToday: ymd === getTodayDateYmd(),
      inCurrentMonth: current.getMonth() === month,
    })
  }

  return days
}

function getCalendarDays(mode: ViewMode, referenceYmd: string) {
  if (mode === 'dia') {
    return getSingleDay(referenceYmd)
  }

  if (mode === 'mes') {
    return getMonthGridDays(referenceYmd)
  }

  return getWeekDays(referenceYmd)
}

function getFetchDays(mode: ViewMode, referenceYmd: string) {
  const days =
    mode === 'dia'
      ? getSingleDay(referenceYmd)
      : mode === 'mes'
        ? getMonthGridDays(referenceYmd).filter((day) => day.inCurrentMonth)
        : getWeekDays(referenceYmd)

  if (days.length === 0) {
    return days
  }

  const firstDay = ymdToDate(days[0].ymd)
  const lastDay = ymdToDate(days[days.length - 1].ymd)

  const withBoundaries: CalendarDay[] = [
    {
      ymd: dateToYmd(addDays(firstDay, -1)),
      dayLabel: DIA_LABELS[addDays(firstDay, -1).getDay()],
      dayNumber: addDays(firstDay, -1).getDate(),
      isToday: dateToYmd(addDays(firstDay, -1)) === getTodayDateYmd(),
      inCurrentMonth: false,
    },
    ...days,
    {
      ymd: dateToYmd(addDays(lastDay, 1)),
      dayLabel: DIA_LABELS[addDays(lastDay, 1).getDay()],
      dayNumber: addDays(lastDay, 1).getDate(),
      isToday: dateToYmd(addDays(lastDay, 1)) === getTodayDateYmd(),
      inCurrentMonth: false,
    },
  ]

  const byDay = new Map<string, CalendarDay>()

  for (const day of withBoundaries) {
    byDay.set(day.ymd, day)
  }

  return Array.from(byDay.values())
}

function getPeriodLabel(mode: ViewMode, referenceYmd: string, days: CalendarDay[]) {
  if (mode === 'dia') {
    return formatDateYmd(referenceYmd)
  }

  if (mode === 'mes') {
    const referenceDate = ymdToDate(referenceYmd)
    return referenceDate.toLocaleDateString('es-PE', {
      month: 'long',
      year: 'numeric',
    })
  }

  return `${formatDateYmd(days[0].ymd)} - ${formatDateYmd(days[days.length - 1].ymd)}`
}

function padHour(hour: number) {
  return String(hour).padStart(2, '0')
}

function formatHourLabel(hour: number) {
  return `${padHour(hour)}:00`
}

function normalizeTimeForInput(time: string | null) {
  if (!time) return ''
  return time.slice(0, 5)
}

function toMinutes(time: string | null) {
  if (!time) return null
  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null
  }

  return hours * 60 + minutes
}

function formatTimeRangeLabel(start: string | null, end: string | null) {
  const startText = normalizeTimeForInput(start)
  const endText = normalizeTimeForInput(end)

  if (!startText || !endText) {
    return 'Horario no especificado'
  }

  const startMinutes = toMinutes(start)
  const endMinutes = toMinutes(end)
  const nextDaySuffix =
    startMinutes !== null && endMinutes !== null && endMinutes <= startMinutes ? ' (+1 dia)' : ''

  return `${startText} - ${endText}${nextDaySuffix}`
}

function minutesToClockTime(minutes: number) {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const hours = Math.floor(normalized / 60)
  const mins = normalized % 60
  return `${padHour(hours)}:${String(mins).padStart(2, '0')}`
}

function getDayIndex(ymd: string) {
  const date = ymdToDate(ymd)
  return Math.floor(date.getTime() / (1000 * 60 * 60 * 24))
}

function getNextDayYmd(ymd: string) {
  return dateToYmd(addDays(ymdToDate(ymd), 1))
}

function getPreviousDayYmd(ymd: string) {
  return dateToYmd(addDays(ymdToDate(ymd), -1))
}

function getAbsoluteTimeRange(fecha: string, horaInicio: string | null, horaFin: string | null) {
  const start = toMinutes(horaInicio)
  const end = toMinutes(horaFin)

  if (start === null || end === null) {
    return null
  }

  const dayOffset = getDayIndex(fecha) * MINUTES_PER_DAY
  const adjustedEnd = end <= start ? end + MINUTES_PER_DAY : end

  return {
    start: dayOffset + start,
    end: dayOffset + adjustedEnd,
  }
}

function isOvernightRange(horaInicio: string | null, horaFin: string | null) {
  const start = toMinutes(horaInicio)
  const end = toMinutes(horaFin)

  if (start === null || end === null) {
    return false
  }

  return end <= start
}

function horarioAbarcaDia(fechaBase: string, horaInicio: string | null, horaFin: string | null, dia: string) {
  if (fechaBase === dia) {
    return true
  }

  return isOvernightRange(horaInicio, horaFin) && getNextDayYmd(fechaBase) === dia
}

function buildIntervalSummary(fecha: string, horaInicio: string | null, horaFin: string | null) {
  const startText = normalizeTimeForInput(horaInicio)
  const endText = normalizeTimeForInput(horaFin)

  if (!startText || !endText || !fecha) {
    return ''
  }

  const endDate = isOvernightRange(horaInicio, horaFin) ? getNextDayYmd(fecha) : fecha
  return `${formatDateYmd(fecha)} ${startText} -> ${formatDateYmd(endDate)} ${endText}`
}

function getRangeDuration(horaInicio: string | null, horaFin: string | null) {
  const range = getAbsoluteTimeRange('2000-01-01', horaInicio, horaFin)

  if (!range) {
    return null
  }

  return Math.max(range.end - range.start, 30)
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

  for (const value of Object.values(data as Record<string, unknown>)) {
    if (typeof value === 'string' && value.trim()) {
      return value
    }

    if (Array.isArray(value)) {
      const firstText = value.find(
        (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
      )
      if (firstText) {
        return firstText
      }
    }
  }

  return fallbackMessage
}

function hashText(value: string) {
  let hash = 0

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index)
    hash |= 0
  }

  return Math.abs(hash)
}

function getUserSlotKey(item: HorarioListItem) {
  if (typeof item.usuarioId === 'number') {
    return `id-${item.usuarioId}`
  }

  return `name-${item.usuarioNombre}`
}

function getUserInitials(fullName: string) {
  const words = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) {
    return 'NA'
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase()
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function AdminHorariosPage() {
  const schedulePanelRef = useRef<HTMLElement | null>(null)
  const { can } = useRoleAccess()
  const [viewMode, setViewMode] = useState<ViewMode>('semana')
  const [fechaReferencia, setFechaReferencia] = useState(getTodayDateYmd())
  const [horariosVista, setHorariosVista] = useState<HorarioListItem[]>([])
  const [usuarios, setUsuarios] = useState<UsuarioListItem[]>([])
  const [turnos, setTurnos] = useState<TurnoListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  const [formulario, setFormulario] = useState<HorarioFormData>(FORM_VACIO)
  const [editandoId, setEditandoId] = useState<number | string | null>(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [usuarioInputInitial, setUsuarioInputInitial] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [formError, setFormError] = useState('')
  const [draggedHorarioId, setDraggedHorarioId] = useState<number | string | null>(null)
  const [dragMode, setDragMode] = useState<DragMode | null>(null)
  const [dropSlotKey, setDropSlotKey] = useState<string | null>(null)

  const calendarDays = useMemo(() => getCalendarDays(viewMode, fechaReferencia), [viewMode, fechaReferencia])
  const timelineDays = useMemo(() => calendarDays, [calendarDays])
  const periodLabel = useMemo(() => getPeriodLabel(viewMode, fechaReferencia, calendarDays), [viewMode, fechaReferencia, calendarDays])
  const fetchDays = useMemo(() => getFetchDays(viewMode, fechaReferencia), [viewMode, fechaReferencia])
  const fetchDaySet = useMemo(() => new Set(fetchDays.map((day) => day.ymd)), [fetchDays])

  const weekHours = useMemo(
    () => Array.from({ length: HORA_FIN - HORA_INICIO + 1 }, (_, index) => HORA_INICIO + index),
    [],
  )
  const isDayView = viewMode === 'dia'

  const dayUserOrder = useMemo(() => {
    if (!isDayView) {
      return [] as string[]
    }

    const singleDay = timelineDays[0]?.ymd
    if (!singleDay) {
      return [] as string[]
    }

    const byUser = new Map<string, string>()

    for (const item of horariosVista) {
      if (!horarioAbarcaDia(item.fecha, item.horaInicio, item.horaFin, singleDay)) {
        continue
      }

      byUser.set(getUserSlotKey(item), item.usuarioNombre)
    }

    return Array.from(byUser.entries())
      .sort((a, b) => a[1].localeCompare(b[1], 'es', { sensitivity: 'base' }))
      .map(([key]) => key)
  }, [isDayView, timelineDays, horariosVista])

  const dayUserOrderIndex = useMemo(() => {
    const map = new Map<string, number>()

    dayUserOrder.forEach((key, index) => {
      map.set(key, index)
    })

    return map
  }, [dayUserOrder])

  const usuariosFormulario = useMemo(
    () => usuarios.filter((usuario): usuario is UsuarioListItem & { id: number } => typeof usuario.id === 'number'),
    [usuarios],
  )

  const usuarioOpcionesFormulario = useMemo(
    () =>
      usuariosFormulario.map((usuario) => ({
        id: usuario.id,
        label: `${usuario.nombreCompleto} | DNI: ${usuario.dni || '-'} | Cargo: ${usuario.rol || '-'}`,
        normalizedLabel: normalizeSearchText(
          `${usuario.nombreCompleto} | DNI: ${usuario.dni || '-'} | Cargo: ${usuario.rol || '-'}`,
        ),
      })),
    [usuariosFormulario],
  )

  const turnosFormulario = useMemo(
    () => turnos.filter((turno): turno is TurnoListItem & { id: number } => typeof turno.id === 'number'),
    [turnos],
  )

  const roleByUserId = useMemo(() => {
    const map = new Map<number, string>()

    for (const usuario of usuarios) {
      if (typeof usuario.id !== 'number') {
        continue
      }

      map.set(usuario.id, usuario.rol)
    }

    return map
  }, [usuarios])

  const userNameById = useMemo(() => {
    const map = new Map<number, string>()

    for (const usuario of usuariosFormulario) {
      map.set(usuario.id, usuario.nombreCompleto)
    }

    return map
  }, [usuariosFormulario])

  const turnoById = useMemo(() => {
    const map = new Map<number, TurnoListItem>()

    for (const turno of turnosFormulario) {
      map.set(turno.id, turno)
    }

    return map
  }, [turnosFormulario])

  const turnoSeleccionado = useMemo(() => {
    if (formulario.tipo !== 'turno' || typeof formulario.turno !== 'number') {
      return undefined
    }

    return turnoById.get(formulario.turno)
  }, [formulario.tipo, formulario.turno, turnoById])

  const buildHorarioListItemFromPayload = (
    id: number | string,
    body: HorarioFormData,
    previous?: HorarioListItem,
  ): HorarioListItem => {
    const usuarioNombre = userNameById.get(body.usuario) || previous?.usuarioNombre || `Usuario #${body.usuario}`

    if (body.tipo === 'turno') {
      const turno = typeof body.turno === 'number' ? turnoById.get(body.turno) : undefined
      const turnoId = typeof body.turno === 'number' ? body.turno : (previous?.turnoId ?? null)
      const turnoNombre = turno?.nombre || 'Turno'
      const horaInicio = turno?.horaInicio ?? previous?.horaInicio ?? null
      const horaFin = turno?.horaFin ?? previous?.horaFin ?? null
      const horario =
        horaInicio && horaFin
          ? `${turnoNombre}: ${formatTimeRangeLabel(horaInicio, horaFin)}`
          : (previous?.horario ?? turnoNombre)

      return {
        id,
        fecha: body.fecha,
        tipo: 'turno',
        turnoId,
        usuarioId: body.usuario,
        usuarioNombre,
        horaInicio,
        horaFin,
        horario,
        horasTrabajadas: previous?.horasTrabajadas ?? '-',
      }
    }

    const horaInicio = body.hora_inicio ?? previous?.horaInicio ?? null
    const horaFin = body.hora_fin ?? previous?.horaFin ?? null

    return {
      id,
      fecha: body.fecha,
      tipo: 'horas',
      turnoId: null,
      usuarioId: body.usuario,
      usuarioNombre,
      horaInicio,
      horaFin,
      horario: formatTimeRangeLabel(horaInicio, horaFin),
      horasTrabajadas: previous?.horasTrabajadas ?? '-',
    }
  }

  const syncHorariosCacheForCurrentView = (items: HorarioListItem[]) => {
    clearHorariosCache()

    for (const day of fetchDays) {
      const dayItems = items.filter((item) => item.fecha === day.ymd)
      writeHorariosCache({ fecha: day.ymd }, dayItems)
    }
  }

  const updateHorariosStateAndCache = (updater: (current: HorarioListItem[]) => HorarioListItem[]) => {
    setHorariosVista((current) => {
      const next = updater(current)
      syncHorariosCacheForCurrentView(next)
      return next
    })
  }

  const hasTimeRangeOverlap = (
    rangeA: { start: number; end: number },
    rangeB: { start: number; end: number },
  ) => {
    return rangeA.start < rangeB.end && rangeB.start < rangeA.end
  }

  const getTimeRangeFromHorario = (horario: HorarioListItem) => {
    return getAbsoluteTimeRange(horario.fecha, horario.horaInicio, horario.horaFin)
  }

  const getTimeRangeFromBody = (body: HorarioFormData, previous?: HorarioListItem) => {
    if (body.tipo === 'turno') {
      const turno = typeof body.turno === 'number' ? turnoById.get(body.turno) : undefined
      const inicio = turno?.horaInicio ?? previous?.horaInicio ?? null
      const fin = turno?.horaFin ?? previous?.horaFin ?? null
      return getAbsoluteTimeRange(body.fecha, inicio, fin)
    }

    return getAbsoluteTimeRange(body.fecha, body.hora_inicio ?? null, body.hora_fin ?? null)
  }

  const hasOverlapInCollection = (
    items: HorarioListItem[],
    usuarioId: number,
    range: { start: number; end: number },
    excludeId?: number | string | null,
  ) => {
    return items.some((item) => {
      if (excludeId !== null && excludeId !== undefined && String(item.id) === String(excludeId)) {
        return false
      }

      if (item.usuarioId !== usuarioId) {
        return false
      }

      const itemRange = getTimeRangeFromHorario(item)
      if (!itemRange) {
        return false
      }

      return hasTimeRangeOverlap(range, itemRange)
    })
  }

  const validateNoOverlap = async (
    body: HorarioFormData,
    options?: { excludeId?: number | string | null; previous?: HorarioListItem },
  ) => {
    const range = getTimeRangeFromBody(body, options?.previous)

    if (!range) {
      return null
    }

    if (hasOverlapInCollection(horariosVista, body.usuario, range, options?.excludeId)) {
      return OVERLAP_ERROR_MESSAGE
    }

    try {
      const daysToCheck = [getPreviousDayYmd(body.fecha), body.fecha, getNextDayYmd(body.fecha)]
      const byUserAndNearbyDays = await Promise.all(
        daysToCheck.map((fecha) =>
          listHorarios(
            {
              fecha,
              usuario: body.usuario,
            },
            { forceRefresh: true },
          ),
        ),
      )

      const remoteItems = byUserAndNearbyDays.flat()

      if (hasOverlapInCollection(remoteItems, body.usuario, range, options?.excludeId)) {
        return OVERLAP_ERROR_MESSAGE
      }
    } catch {
      // Si falla la validacion remota, mantenemos la validacion local.
    }

    return null
  }

  const getUserTooltip = (item: HorarioListItem) => {
    if (typeof item.usuarioId !== 'number') {
      return item.usuarioNombre
    }

    const rol = roleByUserId.get(item.usuarioId)

    if (!rol || rol === '-') {
      return item.usuarioNombre
    }

    return `${item.usuarioNombre} - Rol: ${rol}`
  }

  const getEventStyle = (item: HorarioListItem): CSSProperties => {
    const paletteIndex =
      typeof item.usuarioId === 'number'
        ? Math.abs(item.usuarioId) % USER_EVENT_PALETTE.length
        : hashText(item.usuarioNombre) % USER_EVENT_PALETTE.length

    const palette = USER_EVENT_PALETTE[paletteIndex]
    return {
      '--event-bg-start': palette.start,
      '--event-bg-end': palette.end,
      '--event-border': palette.border,
    } as CSSProperties
  }

  const horariosPorSlot = useMemo(() => {
    const bySlot: Record<string, SlotSegment[]> = {}

    for (const horario of horariosVista) {
      const startMinutes = toMinutes(horario.horaInicio)
      const endMinutes = toMinutes(horario.horaFin)

      if (startMinutes === null || endMinutes === null) {
        continue
      }

      const overnight = endMinutes <= startMinutes
      const segments = overnight
        ? [
            {
              day: horario.fecha,
              start: startMinutes,
              end: MINUTES_PER_DAY,
              canStart: true,
              canEnd: false,
            },
            {
              day: getNextDayYmd(horario.fecha),
              start: 0,
              end: endMinutes,
              canStart: false,
              canEnd: true,
            },
          ]
        : [
            {
              day: horario.fecha,
              start: startMinutes,
              end: endMinutes,
              canStart: true,
              canEnd: true,
            },
          ]

      for (const segment of segments) {
        if (segment.end <= segment.start) {
          continue
        }

        const startHour = Math.floor(segment.start / 60)
        const endHourExclusive = Math.max(startHour + 1, Math.ceil(segment.end / 60))

        for (let hour = startHour; hour < endHourExclusive; hour += 1) {
          const key = `${segment.day}-${hour}`

          if (!bySlot[key]) {
            bySlot[key] = []
          }

          bySlot[key].push({
            item: horario,
            isStart: segment.canStart && hour === startHour,
            isEnd: segment.canEnd && hour === endHourExclusive - 1,
          })
        }
      }
    }

    return bySlot
  }, [horariosVista])

  const horariosPorDia = useMemo(() => {
    const byDay: Record<string, HorarioListItem[]> = {}

    for (const horario of horariosVista) {
      if (!byDay[horario.fecha]) {
        byDay[horario.fecha] = []
      }

      byDay[horario.fecha].push(horario)

      if (isOvernightRange(horario.horaInicio, horario.horaFin)) {
        const nextDay = getNextDayYmd(horario.fecha)

        if (!byDay[nextDay]) {
          byDay[nextDay] = []
        }

        byDay[nextDay].push(horario)
      }
    }

    for (const key of Object.keys(byDay)) {
      byDay[key].sort((a, b) => {
        const aStart = a.fecha === key ? (toMinutes(a.horaInicio) ?? 0) : 0
        const bStart = b.fecha === key ? (toMinutes(b.horaInicio) ?? 0) : 0
        return aStart - bStart
      })
    }

    return byDay
  }, [horariosVista])

  const cargarReferencias = async (options?: { forceRefresh?: boolean; background?: boolean }) => {
    try {
      const [usuariosData, turnosData] = await Promise.all([
        listUsuarios({ forceRefresh: options?.forceRefresh }),
        listTurnos({ forceRefresh: options?.forceRefresh }),
      ])
      setUsuarios(usuariosData)
      setTurnos(turnosData)
    } catch (error) {
      if (!options?.background) {
        setFetchError(
          axios.isAxiosError<{ detail?: string }>(error)
            ? (error.response?.data?.detail ?? 'No se pudieron cargar las referencias de horarios.')
            : 'No se pudieron cargar las referencias de horarios.',
        )
      }
    }
  }

  const cargarHorariosVista = async (
    referenceDateYmd: string,
    mode: ViewMode,
    options?: { forceRefresh?: boolean; background?: boolean },
  ) => {
    if (!options?.background) {
      setIsLoading(true)
      setFetchError('')
    }

    try {
      const days = getFetchDays(mode, referenceDateYmd)
      const response = await Promise.all(days.map((day) => listHorarios({ fecha: day.ymd }, options)))
      setHorariosVista(response.flat())
    } catch (err) {
      if (!options?.background) {
        setFetchError(
          axios.isAxiosError<{ detail?: string }>(err)
            ? (err.response?.data?.detail ?? 'No se pudo cargar el calendario de horarios.')
            : 'No se pudo cargar el calendario de horarios.',
        )
      }
    } finally {
      if (!options?.background) {
        setIsLoading(false)
      }
    }
  }

  useEffect(() => {
    const cachedUsuarios = readUsuariosCache()
    const cachedTurnos = readTurnosCache()

    if (cachedUsuarios) {
      setUsuarios(cachedUsuarios)
    }

    if (cachedTurnos) {
      setTurnos(cachedTurnos)
    }

    if (cachedUsuarios || cachedTurnos) {
      void cargarReferencias({ forceRefresh: true, background: true })
      return
    }

    void cargarReferencias()
  }, [])

  useEffect(() => {
    const cachedByDay = fetchDays.map((day) => readHorariosCache({ fecha: day.ymd }))
    const hasFullCache = cachedByDay.every((items) => Array.isArray(items))

    if (hasFullCache) {
      setHorariosVista(cachedByDay.flatMap((items) => items ?? []))
      setIsLoading(false)
      void cargarHorariosVista(fechaReferencia, viewMode, { forceRefresh: true, background: true })
      return
    }

    void cargarHorariosVista(fechaReferencia, viewMode)
  }, [fechaReferencia, viewMode, fetchDays])

  const moverPeriodo = (step: number) => {
    const date = ymdToDate(fechaReferencia)

    if (viewMode === 'dia') {
      setFechaReferencia(dateToYmd(addDays(date, step)))
      return
    }

    if (viewMode === 'semana') {
      setFechaReferencia(dateToYmd(addDays(date, step * 7)))
      return
    }

    const monthDate = new Date(date.getFullYear(), date.getMonth() + step, 1)
    setFechaReferencia(dateToYmd(monthDate))
  }

  const abrirCrearEnSlot = (fecha: string, hour: number) => {
    if (!can('horarios.create')) {
      return
    }

    const horaInicio = `${padHour(hour)}:00`
    const horaFin = hour === 23 ? '23:59' : `${padHour(hour + 1)}:00`

    setFormulario({
      ...FORM_VACIO,
      usuario: 0,
      fecha,
      tipo: 'horas',
      hora_inicio: horaInicio,
      hora_fin: horaFin,
    })
    setEditandoId(null)
    setUsuarioInputInitial('')
    setFormError('')
    setMostrarFormulario(true)
  }

  const abrirCrear = () => {
    if (!can('horarios.create')) {
      return
    }

    setFormulario({
      ...FORM_VACIO,
      fecha: fechaReferencia,
      usuario: 0,
    })
    setEditandoId(null)
    setUsuarioInputInitial('')
    setFormError('')
    setMostrarFormulario(true)
  }

  const abrirEditar = (item: HorarioListItem) => {
    if (!can('horarios.edit')) {
      return
    }

    const usuarioOption =
      typeof item.usuarioId === 'number'
        ? usuarioOpcionesFormulario.find((option) => option.id === item.usuarioId)
        : undefined

    setFormulario({
      usuario: item.usuarioId ?? 0,
      fecha: item.fecha,
      tipo: item.tipo as TipoHorario,
      turno: item.turnoId ?? undefined,
      hora_inicio: normalizeTimeForInput(item.horaInicio),
      hora_fin: normalizeTimeForInput(item.horaFin),
    })
    setEditandoId(item.id)
    setUsuarioInputInitial(usuarioOption?.label ?? item.usuarioNombre)
    setFormError('')
    setMostrarFormulario(true)
  }

  const moverHorarioASlot = async (
    horarioId: number | string,
    fechaDestino: string,
    horaDestino: number,
  ) => {
    const horario = horariosVista.find((item) => item.id === horarioId)

    if (!horario) {
      return
    }

    if (typeof horario.usuarioId !== 'number') {
      setFetchError('No se puede mover este horario: usuario no valido.')
      return
    }

    const inicioActual = toMinutes(horario.horaInicio)
    const finActual = toMinutes(horario.horaFin)
    const horaActual = inicioActual === null ? null : Math.floor(inicioActual / 60)

    if (horario.fecha === fechaDestino && horaActual === horaDestino) {
      return
    }

    try {
      setFetchError('')

      if (horario.tipo === 'turno') {
        if (typeof horario.turnoId !== 'number') {
          setFetchError('No se puede mover este horario por turno.')
          return
        }

        const body: HorarioFormData = {
          usuario: horario.usuarioId,
          fecha: fechaDestino,
          tipo: 'turno',
          turno: horario.turnoId,
        }

        const overlapMessage = await validateNoOverlap(body, {
          excludeId: horario.id,
          previous: horario,
        })

        if (overlapMessage) {
          setFetchError(overlapMessage)
          return
        }

        const actualizado = await updateHorario(horario.id, body)
        const horarioActualizado = actualizado ?? buildHorarioListItemFromPayload(horario.id, body, horario)

        updateHorariosStateAndCache((current) =>
          current.map((item) => (item.id === horario.id ? { ...item, ...horarioActualizado, id: item.id } : item)),
        )
      } else if (horario.tipo === 'horas') {
        if (inicioActual === null || finActual === null) {
          setFetchError('No se puede mover este horario por horas.')
          return
        }

        const duracion = getRangeDuration(horario.horaInicio, horario.horaFin)

        if (duracion === null) {
          setFetchError('No se puede mover este horario por horas.')
          return
        }

        const nuevoInicio = horaDestino * 60
        const nuevoFin = nuevoInicio + duracion

        const body: HorarioFormData = {
          usuario: horario.usuarioId,
          fecha: fechaDestino,
          tipo: 'horas',
          hora_inicio: minutesToClockTime(nuevoInicio),
          hora_fin: minutesToClockTime(nuevoFin),
        }

        const overlapMessage = await validateNoOverlap(body, {
          excludeId: horario.id,
          previous: horario,
        })

        if (overlapMessage) {
          setFetchError(overlapMessage)
          return
        }

        const actualizado = await updateHorario(horario.id, body)
        const horarioActualizado = actualizado ?? buildHorarioListItemFromPayload(horario.id, body, horario)

        updateHorariosStateAndCache((current) =>
          current.map((item) => (item.id === horario.id ? { ...item, ...horarioActualizado, id: item.id } : item)),
        )
      } else {
        setFetchError('Tipo de horario no soportado para arrastrar.')
        return
      }
    } catch (error) {
      setFetchError(getApiErrorMessage(error, 'No se pudo mover el horario.'))
    }
  }

  const redimensionarHorarioEnSlot = async (
    horarioId: number | string,
    fechaDestino: string,
    horaDestino: number,
    mode: Exclude<DragMode, 'move'>,
  ) => {
    const horario = horariosVista.find((item) => item.id === horarioId)

    if (!horario) {
      return
    }

    if (horario.tipo !== 'horas') {
      setFetchError('Solo se puede redimensionar horarios de tipo horas.')
      return
    }

    if (typeof horario.usuarioId !== 'number') {
      setFetchError('No se puede redimensionar este horario: usuario no valido.')
      return
    }

    const inicioActual = toMinutes(horario.horaInicio)
    const finActual = toMinutes(horario.horaFin)

    if (inicioActual === null || finActual === null) {
      setFetchError('No se pudo redimensionar el horario seleccionado.')
      return
    }

    const dayDiff = getDayIndex(fechaDestino) - getDayIndex(horario.fecha)

    if (mode === 'resize-start' && dayDiff !== 0) {
      setFetchError('Para ajustar la hora de inicio, usa una celda del dia de inicio del horario.')
      return
    }

    if (mode === 'resize-end' && (dayDiff < 0 || dayDiff > 1)) {
      setFetchError('La hora de fin solo se puede ajustar en el mismo dia o en el dia siguiente.')
      return
    }

    let nuevoInicio = inicioActual
    let nuevoFinAbsoluto = finActual <= inicioActual ? finActual + MINUTES_PER_DAY : finActual

    if (mode === 'resize-start') {
      nuevoInicio = horaDestino * 60
      if (nuevoInicio >= nuevoFinAbsoluto - 30) {
        nuevoInicio = nuevoFinAbsoluto - 30
      }
      if (nuevoInicio < 0) {
        nuevoInicio = 0
      }
    }

    if (mode === 'resize-end') {
      nuevoFinAbsoluto = dayDiff * MINUTES_PER_DAY + (horaDestino + 1) * 60

      if (nuevoFinAbsoluto <= nuevoInicio + 30) {
        nuevoFinAbsoluto = nuevoInicio + 30
      }

      const maxEnd = 2 * MINUTES_PER_DAY - 1
      if (nuevoFinAbsoluto > maxEnd) {
        nuevoFinAbsoluto = maxEnd
      }
    }

    try {
      setFetchError('')
      const body: HorarioFormData = {
        usuario: horario.usuarioId,
        fecha: horario.fecha,
        tipo: 'horas',
        hora_inicio: minutesToClockTime(nuevoInicio),
        hora_fin: minutesToClockTime(nuevoFinAbsoluto),
      }

      const overlapMessage = await validateNoOverlap(body, {
        excludeId: horario.id,
        previous: horario,
      })

      if (overlapMessage) {
        setFetchError(overlapMessage)
        return
      }

      const actualizado = await updateHorario(horario.id, body)
      const horarioActualizado = actualizado ?? buildHorarioListItemFromPayload(horario.id, body, horario)

      updateHorariosStateAndCache((current) =>
        current.map((item) => (item.id === horario.id ? { ...item, ...horarioActualizado, id: item.id } : item)),
      )
    } catch (error) {
      setFetchError(getApiErrorMessage(error, 'No se pudo redimensionar el horario.'))
    }
  }

  const buildDragData = (horarioId: number | string, mode: DragMode) =>
    JSON.stringify({ horarioId: String(horarioId), mode })

  const readDragData = (event: DragEvent<HTMLElement>) => {
    const raw = event.dataTransfer.getData('application/x-horario-drag')

    if (!raw) {
      return null
    }

    try {
      const parsed = JSON.parse(raw) as { horarioId?: string; mode?: DragMode }
      if (!parsed.horarioId || !parsed.mode) {
        return null
      }

      return parsed
    } catch {
      return null
    }
  }

  const handleEventDragStart = (event: DragEvent<HTMLButtonElement>, horarioId: number | string) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-horario-drag', buildDragData(horarioId, 'move'))
    event.dataTransfer.setData('text/plain', String(horarioId))
    setDraggedHorarioId(horarioId)
    setDragMode('move')
  }

  const handleResizeDragStart = (
    event: DragEvent<HTMLSpanElement>,
    horarioId: number | string,
    mode: Exclude<DragMode, 'move'>,
  ) => {
    event.stopPropagation()
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-horario-drag', buildDragData(horarioId, mode))
    event.dataTransfer.setData('text/plain', String(horarioId))
    setDraggedHorarioId(horarioId)
    setDragMode(mode)
  }

  const handlePanelAutoScrollDuringDrag = (event: DragEvent<HTMLElement>) => {
    if (draggedHorarioId === null) {
      return
    }

    const panel = schedulePanelRef.current

    if (!panel) {
      return
    }

    const rect = panel.getBoundingClientRect()
    const threshold = 56
    const step = 28
    let deltaX = 0
    let deltaY = 0

    if (event.clientX < rect.left + threshold) {
      deltaX = -step
    } else if (event.clientX > rect.right - threshold) {
      deltaX = step
    }

    if (event.clientY < rect.top + threshold) {
      deltaY = -step
    } else if (event.clientY > rect.bottom - threshold) {
      deltaY = step
    }

    if (deltaX !== 0 || deltaY !== 0) {
      panel.scrollBy({ left: deltaX, top: deltaY })
    }
  }

  const handleSlotDrop = async (event: DragEvent<HTMLDivElement>, fechaDestino: string, horaDestino: number) => {
    event.preventDefault()
    const payload = readDragData(event)
    const droppedId = event.dataTransfer.getData('text/plain')
    setDropSlotKey(null)

    const horarioId = payload?.horarioId || droppedId || (draggedHorarioId !== null ? String(draggedHorarioId) : '')
    const resolvedMode: DragMode = payload?.mode || dragMode || 'move'

    setDraggedHorarioId(null)
    setDragMode(null)

    if (!horarioId) {
      return
    }

    const horario = horariosVista.find((item) => String(item.id) === horarioId)
    if (!horario) {
      return
    }

    if (resolvedMode === 'move') {
      await moverHorarioASlot(horario.id, fechaDestino, horaDestino)
      return
    }

    await redimensionarHorarioEnSlot(horario.id, fechaDestino, horaDestino, resolvedMode)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setEditandoId(null)
    setUsuarioInputInitial('')
    setFormError('')
  }

  const handleUsuarioInputChange = (value: string) => {
    const normalizedValue = normalizeSearchText(value)
    const option = usuarioOpcionesFormulario.find((item) => item.normalizedLabel === normalizedValue)

    setFormulario((prev) => {
      const nextUsuario = option?.id ?? 0

      if (prev.usuario === nextUsuario) {
        return prev
      }

      return {
        ...prev,
        usuario: nextUsuario,
      }
    })
  }

  const guardar = async () => {
    if ((editandoId === null && !can('horarios.create')) || (editandoId !== null && !can('horarios.edit'))) {
      setFormError('No tienes permisos para guardar horarios.')
      return
    }

    if (!formulario.usuario) {
      setFormError('Selecciona un usuario.')
      return
    }
    if (!formulario.fecha) {
      setFormError('La fecha es obligatoria.')
      return
    }
    if (formulario.tipo === 'turno' && !formulario.turno) {
      setFormError('Selecciona un turno.')
      return
    }
    if (formulario.tipo === 'horas' && (!formulario.hora_inicio || !formulario.hora_fin)) {
      setFormError('Hora inicio y hora fin son obligatorias.')
      return
    }

    const body: HorarioFormData = {
      usuario: formulario.usuario,
      fecha: formulario.fecha,
      tipo: formulario.tipo,
      ...(formulario.tipo === 'turno'
        ? { turno: formulario.turno }
        : { hora_inicio: formulario.hora_inicio, hora_fin: formulario.hora_fin }),
    }

    setGuardando(true)
    setFormError('')
    try {
      const overlapMessage = await validateNoOverlap(body, {
        excludeId: editandoId,
        previous: editandoId !== null ? horariosVista.find((item) => item.id === editandoId) : undefined,
      })

      if (overlapMessage) {
        setFormError(overlapMessage)
        return
      }

      if (editandoId !== null) {
        const previo = horariosVista.find((item) => item.id === editandoId)
        const actualizado = await updateHorario(editandoId, body)
        const horarioActualizado = actualizado ?? buildHorarioListItemFromPayload(editandoId, body, previo)

        updateHorariosStateAndCache((current) =>
          current.map((item) => (item.id === editandoId ? { ...item, ...horarioActualizado, id: item.id } : item)),
        )
      } else {
        const creado = await createHorario(body)

        if (creado) {
          updateHorariosStateAndCache((current) => {
            const sinDuplicados = current.filter((item) => item.id !== creado.id)

            if (!fetchDaySet.has(creado.fecha)) {
              return sinDuplicados
            }

            return [creado, ...sinDuplicados]
          })
        } else {
          await cargarHorariosVista(fechaReferencia, viewMode, { forceRefresh: true })
        }
      }
      cerrarFormulario()
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'No se pudo guardar el horario.'))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (id: number | string) => {
    if (!can('horarios.delete')) {
      return
    }

    if (!confirm('¿Eliminar este horario?')) return
    try {
      await deleteHorario(id)
      updateHorariosStateAndCache((current) => current.filter((item) => item.id !== id))
      if (editandoId === id) {
        cerrarFormulario()
      }
    } catch {
      alert('No se pudo eliminar el horario.')
    }
  }

  return (
    <section className="admin-page">
      <div className="schedule-toolbar">
        <h2>Horarios</h2>
        <div className="schedule-toolbar__actions">
          <div className="schedule-view-switch" role="group" aria-label="Modo de vista de horarios">
            <button
              className={viewMode === 'dia' ? 'schedule-view-btn is-active' : 'schedule-view-btn'}
              onClick={() => setViewMode('dia')}
              type="button"
            >
              Dia
            </button>
            <button
              className={viewMode === 'semana' ? 'schedule-view-btn is-active' : 'schedule-view-btn'}
              onClick={() => setViewMode('semana')}
              type="button"
            >
              Semana
            </button>
            <button
              className={viewMode === 'mes' ? 'schedule-view-btn is-active' : 'schedule-view-btn'}
              onClick={() => setViewMode('mes')}
              type="button"
            >
              Mes
            </button>
          </div>

          {can('horarios.create') && (
            <button className="admin-header__logout" onClick={abrirCrear} type="button">
              + Nuevo horario
            </button>
          )}
        </div>
      </div>

      <article className="admin-panel schedule-week-nav">
        <div className="schedule-week-nav__buttons">
          <button className="admin-header__logout" onClick={() => moverPeriodo(-1)} type="button">
            {viewMode === 'mes' ? 'Mes anterior' : viewMode === 'semana' ? 'Semana anterior' : 'Dia anterior'}
          </button>
          <button className="admin-header__logout" onClick={() => setFechaReferencia(getTodayDateYmd())} type="button">
            Hoy
          </button>
          <button className="admin-header__logout" onClick={() => moverPeriodo(1)} type="button">
            {viewMode === 'mes' ? 'Mes siguiente' : viewMode === 'semana' ? 'Semana siguiente' : 'Dia siguiente'}
          </button>
        </div>
        <p>{periodLabel}</p>
      </article>

      <article className="admin-panel schedule-week-panel" ref={schedulePanelRef}>
        {isLoading && <p>Cargando calendario...</p>}

        {!isLoading && fetchError && (
          <>
            <p className="login-error">{fetchError}</p>
            <button
              className="admin-header__logout"
              onClick={() => {
                clearHorariosCache()
                void cargarHorariosVista(fechaReferencia, viewMode, { forceRefresh: true })
              }}
              type="button"
            >
              Reintentar
            </button>
          </>
        )}

        {!isLoading && !fetchError && (
          <>
            {viewMode === 'mes' ? (
              <>
                <div className="schedule-month-grid">
                  {DIA_LABELS.map((label) => (
                    <div className="schedule-month-grid__head" key={label}>
                      {label}
                    </div>
                  ))}

                  {calendarDays.map((day) => {
                    const dayItems = horariosPorDia[day.ymd] ?? []

                    return (
                      <div
                        className={day.inCurrentMonth ? 'schedule-month-cell' : 'schedule-month-cell is-out-month'}
                        key={day.ymd}
                        onClick={() => abrirCrearEnSlot(day.ymd, 8)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            abrirCrearEnSlot(day.ymd, 8)
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="schedule-month-cell__top">
                          <span>{day.dayLabel}</span>
                          <strong className={day.isToday ? 'is-today' : ''}>{day.dayNumber}</strong>
                        </div>

                        <div className="schedule-month-cell__events">
                          {dayItems.map((item) => {
                            const isContinuationFromPrevDay =
                              item.fecha !== day.ymd && horarioAbarcaDia(item.fecha, item.horaInicio, item.horaFin, day.ymd)

                            return (
                              <button
                                className="schedule-month-event"
                                key={`${item.id}-${day.ymd}`}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  abrirEditar(item)
                                }}
                                style={getEventStyle(item)}
                                title={getUserTooltip(item)}
                                type="button"
                              >
                                <span>{isContinuationFromPrevDay ? '00:00' : (normalizeTimeForInput(item.horaInicio) || '--:--')}</span>
                                <strong>{getUserInitials(item.usuarioNombre)}</strong>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>

                <p className="schedule-helper-text">
                  Haz clic en un dia para crear horario. Los turnos nocturnos se muestran en ambos dias y el fin usa
                  etiqueta +1 dia.
                </p>
              </>
            ) : (
              <>
                <div className={isDayView ? 'schedule-grid schedule-grid--day' : 'schedule-grid schedule-grid--week'}>
                  <div className="schedule-grid__corner">Hora local</div>
                  {timelineDays.map((day) => (
                    <div className="schedule-grid__day" key={day.ymd}>
                      <span>{day.dayLabel}</span>
                      <strong className={day.isToday ? 'is-today' : ''}>{day.dayNumber}</strong>
                    </div>
                  ))}

                  {weekHours.map((hour) => (
                    <Fragment key={`row-${hour}`}>
                      <div className="schedule-grid__time">{formatHourLabel(hour)}</div>
                      {timelineDays.map((day) => {
                        const slotKey = `${day.ymd}-${hour}`
                        const slotSegmentsRaw = horariosPorSlot[slotKey] ?? []
                        const slotSegments = isDayView
                          ? [...slotSegmentsRaw].sort((a, b) => {
                              const aIndex = dayUserOrderIndex.get(getUserSlotKey(a.item)) ?? Number.MAX_SAFE_INTEGER
                              const bIndex = dayUserOrderIndex.get(getUserSlotKey(b.item)) ?? Number.MAX_SAFE_INTEGER
                              return aIndex - bIndex
                            })
                          : slotSegmentsRaw

                        return (
                          <div
                            className={
                              dropSlotKey === slotKey
                                ? 'schedule-slot is-drop-target'
                                : slotSegments.length > 0
                                  ? 'schedule-slot has-event'
                                  : 'schedule-slot'
                            }
                            key={slotKey}
                            onClick={() => abrirCrearEnSlot(day.ymd, hour)}
                            onDragEnter={() => setDropSlotKey(slotKey)}
                            onDragLeave={() => setDropSlotKey((current) => (current === slotKey ? null : current))}
                            onDragOver={(event) => {
                              event.preventDefault()
                              handlePanelAutoScrollDuringDrag(event)
                              setDropSlotKey(slotKey)
                            }}
                            onDrop={(event) => {
                              void handleSlotDrop(event, day.ymd, hour)
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                abrirCrearEnSlot(day.ymd, hour)
                              }
                            }}
                            role="button"
                            style={
                              isDayView
                                ? ({
                                    '--day-user-columns': Math.max(dayUserOrder.length, 1),
                                  } as CSSProperties)
                                : undefined
                            }
                            tabIndex={0}
                          >
                            {slotSegments.map((segment) => {
                              const item = segment.item
                              const userLabel = isDayView ? item.usuarioNombre : getUserInitials(item.usuarioNombre)
                              const segmentClass = `schedule-event ${isDayView ? 'schedule-event--day-vertical' : ''} ${segment.isStart ? 'schedule-event--start' : ''} ${segment.isEnd ? 'schedule-event--end' : ''} ${!segment.isStart && !segment.isEnd ? 'schedule-event--middle' : ''}`

                              return (
                                <button
                                  className={
                                    draggedHorarioId === item.id
                                      ? dragMode === 'move'
                                        ? `${segmentClass} is-dragging`
                                        : `${segmentClass} is-resizing`
                                      : segmentClass
                                  }
                                  draggable
                                  key={`${item.id}-${slotKey}`}
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    abrirEditar(item)
                                  }}
                                  onDragEnd={() => {
                                    setDraggedHorarioId(null)
                                    setDragMode(null)
                                    setDropSlotKey(null)
                                  }}
                                  onDragStart={(event) => {
                                    handleEventDragStart(event, item.id)
                                  }}
                                  style={
                                    isDayView
                                      ? ({
                                          ...getEventStyle(item),
                                          gridColumnStart:
                                            (dayUserOrderIndex.get(getUserSlotKey(item)) ?? dayUserOrder.length) + 1,
                                        } as CSSProperties)
                                      : getEventStyle(item)
                                  }
                                  title={getUserTooltip(item)}
                                  type="button"
                                >
                                  {item.tipo === 'horas' && segment.isStart && (
                                    <span
                                      className="schedule-event__resize-handle schedule-event__resize-handle--top"
                                      draggable
                                      onClick={(event) => {
                                        event.preventDefault()
                                        event.stopPropagation()
                                      }}
                                      onDragStart={(event) => {
                                        handleResizeDragStart(event, item.id, 'resize-start')
                                      }}
                                      onMouseDown={(event) => {
                                        event.stopPropagation()
                                      }}
                                      title="Arrastra para ajustar hora de inicio"
                                    />
                                  )}

                                  {segment.isStart ? (
                                    <>
                                      <span>{normalizeTimeForInput(item.horaInicio)}</span>
                                      <strong
                                        className={
                                          isDayView
                                            ? 'schedule-event__user'
                                            : 'schedule-event__user schedule-event__user--initials'
                                        }
                                      >
                                        {userLabel}
                                      </strong>
                                    </>
                                  ) : segment.isEnd ? (
                                    <>
                                      <span className="schedule-event__continuation">
                                        Fin {normalizeTimeForInput(item.horaFin)}
                                        {isOvernightRange(item.horaInicio, item.horaFin) ? ' (+1 dia)' : ''}
                                      </span>
                                      <strong
                                        className={
                                          isDayView
                                            ? 'schedule-event__continuation'
                                            : 'schedule-event__continuation schedule-event__user--initials'
                                        }
                                      >
                                        {userLabel}
                                      </strong>
                                    </>
                                  ) : (
                                    <>
                                      <span className="schedule-event__continuation">En curso</span>
                                      <strong
                                        className={
                                          isDayView
                                            ? 'schedule-event__continuation'
                                            : 'schedule-event__continuation schedule-event__user--initials'
                                        }
                                      >
                                        {userLabel}
                                      </strong>
                                    </>
                                  )}

                                  {item.tipo === 'horas' && segment.isEnd && (
                                    <span
                                      className="schedule-event__resize-handle schedule-event__resize-handle--bottom"
                                      draggable
                                      onClick={(event) => {
                                        event.preventDefault()
                                        event.stopPropagation()
                                      }}
                                      onDragStart={(event) => {
                                        handleResizeDragStart(event, item.id, 'resize-end')
                                      }}
                                      onMouseDown={(event) => {
                                        event.stopPropagation()
                                      }}
                                      title="Arrastra para ajustar hora de fin"
                                    />
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )
                      })}
                    </Fragment>
                  ))}
                </div>

                <p className="schedule-helper-text">
                  Haz clic en una celda para crear. Arrastra el evento para moverlo y sus bordes para ajustar duracion.
                  Los colores distinguen usuarios. Si hora fin es menor o igual que hora inicio, se considera +1 dia.
                </p>
              </>
            )}
          </>
        )}
      </article>

      {mostrarFormulario && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar horario' : 'Nuevo horario'}</h3>
            <div className="schedule-form-grid">
              <label htmlFor="h-usuario" className="schedule-form-label">
                Usuario
              </label>
              <input
                id="h-usuario"
                defaultValue={usuarioInputInitial}
                className="schedule-form-control"
                list="h-usuario-opciones"
                key={`usuario-input-${editandoId ?? 'nuevo'}-${usuarioInputInitial}`}
                onInput={(e) => handleUsuarioInputChange((e.target as HTMLInputElement).value)}
                placeholder="Escribe nombre, DNI o cargo"
                type="text"
              />
              <datalist id="h-usuario-opciones">
                {usuarioOpcionesFormulario.map((u) => (
                  <option key={u.id} value={u.label} />
                ))}
              </datalist>

              <label htmlFor="h-fecha" className="schedule-form-label">
                Fecha
              </label>
              <input
                id="h-fecha"
                onChange={(e) => setFormulario({ ...formulario, fecha: e.target.value })}
                className="schedule-form-control"
                type="date"
                value={formulario.fecha}
              />

              <label htmlFor="h-tipo" className="schedule-form-label">
                Tipo
              </label>
              <select
                id="h-tipo"
                onChange={(e) =>
                  setFormulario({
                    ...formulario,
                    tipo: e.target.value as TipoHorario,
                    turno: undefined,
                    hora_inicio: '',
                    hora_fin: '',
                  })
                }
                className="schedule-form-control"
                value={formulario.tipo}
              >
                <option value="horas">Por horas</option>
                <option value="turno">Por turno</option>
              </select>

              {formulario.tipo === 'turno' && (
                <>
                  <label htmlFor="h-turno" className="schedule-form-label">
                    Turno
                  </label>
                  <select
                    id="h-turno"
                    onChange={(e) => setFormulario({ ...formulario, turno: Number(e.target.value) })}
                    className="schedule-form-control"
                    value={formulario.turno ?? ''}
                  >
                    <option value="">— Selecciona turno —</option>
                    {turnosFormulario.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre} ({normalizeTimeForInput(t.horaInicio)} - {normalizeTimeForInput(t.horaFin)}
                        {isOvernightRange(t.horaInicio, t.horaFin) ? ' +1 dia' : ''})
                      </option>
                    ))}
                  </select>

                  {turnoSeleccionado && (
                    <p className="schedule-helper-text">
                      Intervalo real: {buildIntervalSummary(formulario.fecha, turnoSeleccionado.horaInicio, turnoSeleccionado.horaFin)}
                    </p>
                  )}
                </>
              )}

              {formulario.tipo === 'horas' && (
                <>
                  <label htmlFor="h-inicio" className="schedule-form-label">
                    Hora inicio
                  </label>
                  <input
                    id="h-inicio"
                    onChange={(e) => setFormulario({ ...formulario, hora_inicio: e.target.value })}
                    className="schedule-form-control"
                    type="time"
                    value={formulario.hora_inicio}
                  />

                  <label htmlFor="h-fin" className="schedule-form-label">
                    Hora fin
                  </label>
                  <input
                    id="h-fin"
                    onChange={(e) => setFormulario({ ...formulario, hora_fin: e.target.value })}
                    className="schedule-form-control"
                    type="time"
                    value={formulario.hora_fin}
                  />

                  {formulario.hora_inicio && formulario.hora_fin && (
                    <p className="schedule-helper-text">
                      Intervalo real: {buildIntervalSummary(formulario.fecha, formulario.hora_inicio, formulario.hora_fin)}
                    </p>
                  )}
                </>
              )}

              {formError && <p className="login-error">{formError}</p>}

              <div className="schedule-form-actions">
                <button
                  disabled={guardando}
                  onClick={() => guardar()}
                  className="schedule-primary-btn"
                  type="button"
                >
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
                <button className="admin-header__logout" disabled={guardando} onClick={cerrarFormulario} type="button">
                  Cancelar
                </button>
                {editandoId !== null && can('horarios.delete') && (
                  <button
                    className="schedule-danger-btn"
                    disabled={guardando}
                    onClick={() => eliminar(editandoId)}
                    type="button"
                  >
                    Eliminar horario
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
