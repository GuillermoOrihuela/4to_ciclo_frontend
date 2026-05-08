import { apiClient } from '../auth/httpClient'
import { getAuthCacheScope } from '../auth/AuthStore'
import { listUsuarios } from './usuariosService'

const HORARIOS_CACHE_PREFIX = 'horarios:list:v1'
const HORARIOS_CACHE_TTL_MS = 2 * 60 * 1000

export type TipoHorario = 'turno' | 'horas'

export type HorarioFormData = {
  usuario: number
  fecha: string
  tipo: TipoHorario
  turno?: number
  hora_inicio?: string
  hora_fin?: string
}

type TurnoDetalleApi = {
  nombre?: string
  nombre_display?: string
  hora_inicio?: string
  hora_fin?: string
}

type UsuarioDetalleApi = {
  nombres?: string
  apellidos?: string
  usuario?: string
}

type HorarioApi = {
  id?: number
  fecha?: string
  tipo?: string
  turno?: number
  hora_inicio?: string
  hora_fin?: string
  horas_trabajadas?: string
  usuario?: number
  usuario_detalle?: UsuarioDetalleApi
  turno_detalle?: TurnoDetalleApi
}

type HorariosApiResponse =
  | HorarioApi[]
  | {
      results?: HorarioApi[]
    }

let usuariosNombreCache: Map<number, string> | null = null
let usuariosNombreCachePromise: Promise<Map<number, string>> | null = null

export type ListHorariosParams = {
  fecha?: string
  usuario?: number
}

export type HorarioListItem = {
  id: number | string
  fecha: string
  tipo: string
  turnoId: number | null
  usuarioId: number | null
  usuarioNombre: string
  horaInicio: string | null
  horaFin: string | null
  horario: string
  horasTrabajadas: string
}

type HorariosCacheRecord = {
  savedAt: number
  data: HorarioListItem[]
}

function getUsuarioNombre(item: HorarioApi) {
  const fullName = `${item.usuario_detalle?.nombres ?? ''} ${item.usuario_detalle?.apellidos ?? ''}`.trim()

  if (fullName) {
    return fullName
  }

  if (item.usuario_detalle?.usuario) {
    return item.usuario_detalle.usuario
  }

  if (item.usuario) {
    return `Usuario #${item.usuario}`
  }

  return 'Sin usuario'
}

function toMinutes(time?: string) {
  if (!time) {
    return null
  }

  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null
  }

  return hours * 60 + minutes
}

function formatHorarioRangoLabel(inicio?: string, fin?: string) {
  if (!inicio || !fin) {
    return 'Horario no especificado'
  }

  const inicioMin = toMinutes(inicio)
  const finMin = toMinutes(fin)
  const isNextDay = inicioMin !== null && finMin !== null && finMin <= inicioMin

  return `${inicio} - ${fin}${isNextDay ? ' (+1 dia)' : ''}`
}

function getHorarioLabel(item: HorarioApi) {
  const isTurno = item.tipo === 'turno'

  if (isTurno) {
    const turnoNombre = item.turno_detalle?.nombre_display || item.turno_detalle?.nombre || 'Turno'
    const inicio = item.turno_detalle?.hora_inicio
    const fin = item.turno_detalle?.hora_fin

    if (inicio && fin) {
      return `${turnoNombre}: ${formatHorarioRangoLabel(inicio, fin)}`
    }

    return turnoNombre
  }

  if (item.hora_inicio && item.hora_fin) {
    return formatHorarioRangoLabel(item.hora_inicio, item.hora_fin)
  }

  return 'Horario no especificado'
}

function mapHorarioApiToListItem(item: HorarioApi, index: number): HorarioListItem {
  return {
    id: item.id ?? `horario-${index}`,
    fecha: item.fecha || '-',
    tipo: item.tipo || '-',
    turnoId: item.turno ?? null,
    usuarioId: item.usuario ?? null,
    usuarioNombre: getUsuarioNombre(item),
    horaInicio: item.tipo === 'turno' ? (item.turno_detalle?.hora_inicio ?? null) : (item.hora_inicio ?? null),
    horaFin: item.tipo === 'turno' ? (item.turno_detalle?.hora_fin ?? null) : (item.hora_fin ?? null),
    horario: getHorarioLabel(item),
    horasTrabajadas: item.horas_trabajadas || '-',
  }
}

async function resolveFallbackUserNames(items: HorarioListItem[]) {
  const needUserNameResolution = items.some(
    (item) => typeof item.usuarioId === 'number' && item.usuarioNombre.startsWith('Usuario #'),
  )

  if (!needUserNameResolution) {
    return items
  }

  try {
    const usuariosNombreMap = await getUsuariosNombreMap()

    return items.map((item) => {
      if (typeof item.usuarioId !== 'number') {
        return item
      }

      if (!item.usuarioNombre.startsWith('Usuario #')) {
        return item
      }

      const nombreReal = usuariosNombreMap.get(item.usuarioId)

      if (!nombreReal) {
        return item
      }

      return {
        ...item,
        usuarioNombre: nombreReal,
      }
    })
  } catch {
    return items
  }
}

function buildHorariosCacheKey(params?: ListHorariosParams) {
  const fecha = params?.fecha ?? ''
  const usuario = typeof params?.usuario === 'number' ? String(params.usuario) : ''
  return `${HORARIOS_CACHE_PREFIX}:${getAuthCacheScope()}:${fecha}|${usuario}`
}

export function readHorariosCache(params?: ListHorariosParams): HorarioListItem[] | null {
  try {
    const raw = localStorage.getItem(buildHorariosCacheKey(params))
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as Partial<HorariosCacheRecord>

    if (!Array.isArray(parsed.data) || typeof parsed.savedAt !== 'number') {
      return null
    }

    if (Date.now() - parsed.savedAt > HORARIOS_CACHE_TTL_MS) {
      return null
    }

    return parsed.data
  } catch {
    return null
  }
}

export function writeHorariosCache(params: ListHorariosParams | undefined, data: HorarioListItem[]) {
  try {
    const payload: HorariosCacheRecord = {
      savedAt: Date.now(),
      data,
    }
    localStorage.setItem(buildHorariosCacheKey(params), JSON.stringify(payload))
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

export function clearHorariosCache() {
  try {
    const scopedPrefix = `${HORARIOS_CACHE_PREFIX}:${getAuthCacheScope()}:`
    const keysToRemove: string[] = []

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (key && key.startsWith(scopedPrefix)) {
        keysToRemove.push(key)
      }
    }

    for (const key of keysToRemove) {
      localStorage.removeItem(key)
    }
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

async function getUsuariosNombreMap() {
  if (usuariosNombreCache) {
    return usuariosNombreCache
  }

  if (usuariosNombreCachePromise) {
    return usuariosNombreCachePromise
  }

  usuariosNombreCachePromise = (async () => {
    const usuarios = await listUsuarios()
    const map = new Map<number, string>()

    for (const usuario of usuarios) {
      if (typeof usuario.id !== 'number') {
        continue
      }

      map.set(usuario.id, usuario.nombreCompleto)
    }

    usuariosNombreCache = map
    return map
  })().finally(() => {
    usuariosNombreCachePromise = null
  })

  return usuariosNombreCachePromise
}

export async function listHorarios(
  params?: ListHorariosParams,
  options?: { forceRefresh?: boolean },
): Promise<HorarioListItem[]> {
  if (!options?.forceRefresh) {
    const cached = readHorariosCache(params)

    if (cached) {
      return cached
    }
  }

  const { data } = await apiClient.get<HorariosApiResponse>('/usuarios/horarios/', {
    params,
  })

  const horarios = Array.isArray(data) ? data : data.results ?? []

  const mapped = horarios.map((item, index) => mapHorarioApiToListItem(item, index))
  const resolved = await resolveFallbackUserNames(mapped)
  writeHorariosCache(params, resolved)
  return resolved
}

export async function createHorario(body: HorarioFormData): Promise<HorarioListItem | null> {
  const { data } = await apiClient.post<HorarioApi>('/usuarios/horarios/', body)

  if (!data || typeof data !== 'object') {
    return null
  }

  const mapped = mapHorarioApiToListItem(data, 0)
  const [resolved] = await resolveFallbackUserNames([mapped])
  return resolved
}

export async function updateHorario(id: number | string, body: HorarioFormData): Promise<HorarioListItem | null> {
  const { data } = await apiClient.put<HorarioApi>(`/usuarios/horarios/${id}/`, body)

  if (!data || typeof data !== 'object') {
    return null
  }

  const mapped = mapHorarioApiToListItem(data, 0)
  const [resolved] = await resolveFallbackUserNames([mapped])
  return resolved
}

export async function deleteHorario(id: number | string) {
  await apiClient.delete(`/usuarios/horarios/${id}/`)
}
