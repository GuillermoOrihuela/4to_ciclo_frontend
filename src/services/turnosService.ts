import { apiClient } from '../auth/httpClient'
import { getAuthCacheScope } from '../auth/AuthStore'

const TURNOS_CACHE_KEY_PREFIX = 'turnos:list:v1'
const TURNOS_CACHE_TTL_MS = 5 * 60 * 1000

export type TurnoFormData = {
  nombre: string
  hora_inicio: string
  hora_fin: string
}

type TurnoApi = {
  id?: number
  nombre?: string
  nombre_display?: string
  hora_inicio?: string
  hora_fin?: string
}

type TurnosApiResponse =
  | TurnoApi[]
  | {
      results?: TurnoApi[]
    }

export type TurnoListItem = {
  id: number | string
  nombre: string
  horaInicio: string
  horaFin: string
}

type TurnosCacheRecord = {
  savedAt: number
  data: TurnoListItem[]
}

function mapTurnoApiToListItem(turno: TurnoApi, index: number): TurnoListItem {
  return {
    id: turno.id ?? `turno-${index}`,
    nombre: turno.nombre_display || turno.nombre || 'Sin nombre',
    horaInicio: turno.hora_inicio || '--:--',
    horaFin: turno.hora_fin || '--:--',
  }
}

function mapTurnosApiResponse(data: TurnosApiResponse): TurnoListItem[] {
  const turnos = Array.isArray(data) ? data : data.results ?? []
  return turnos.map((turno, index) => mapTurnoApiToListItem(turno, index))
}

function getTurnosCacheKey() {
  return `${TURNOS_CACHE_KEY_PREFIX}:${getAuthCacheScope()}`
}

export function readTurnosCache(): TurnoListItem[] | null {
  try {
    const raw = localStorage.getItem(getTurnosCacheKey())
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as Partial<TurnosCacheRecord>

    if (!Array.isArray(parsed.data) || typeof parsed.savedAt !== 'number') {
      return null
    }

    if (Date.now() - parsed.savedAt > TURNOS_CACHE_TTL_MS) {
      return null
    }

    return parsed.data
  } catch {
    return null
  }
}

export function writeTurnosCache(data: TurnoListItem[]) {
  try {
    const payload: TurnosCacheRecord = {
      savedAt: Date.now(),
      data,
    }
    localStorage.setItem(getTurnosCacheKey(), JSON.stringify(payload))
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

export function clearTurnosCache() {
  try {
    localStorage.removeItem(getTurnosCacheKey())
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

export async function listTurnos(options?: { forceRefresh?: boolean }): Promise<TurnoListItem[]> {
  if (!options?.forceRefresh) {
    const cached = readTurnosCache()

    if (cached) {
      return cached
    }
  }

  const { data } = await apiClient.get<TurnosApiResponse>('/usuarios/turnos/')
  const turnos = mapTurnosApiResponse(data)
  writeTurnosCache(turnos)
  return turnos
}

export async function createTurno(body: TurnoFormData): Promise<TurnoListItem | null> {
  const { data } = await apiClient.post<TurnoApi>('/usuarios/turnos/', body)

  if (!data || typeof data !== 'object') {
    return null
  }

  return mapTurnoApiToListItem(data, 0)
}

export async function updateTurno(id: number | string, body: TurnoFormData): Promise<TurnoListItem | null> {
  const { data } = await apiClient.put<TurnoApi>(`/usuarios/turnos/${id}/`, body)

  if (!data || typeof data !== 'object') {
    return null
  }

  return mapTurnoApiToListItem(data, 0)
}

export async function deleteTurno(id: number | string) {
  await apiClient.delete(`/usuarios/turnos/${id}/`)
}
