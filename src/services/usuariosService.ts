import { apiClient } from '../auth/httpClient'
import { getAuthCacheScope } from '../auth/AuthStore'

const USUARIOS_CACHE_KEY_PREFIX = 'usuarios:list:v1'
const USUARIOS_CACHE_TTL_MS = 5 * 60 * 1000

type UsuarioApi = {
  id_persona?: number
  id?: number
  nombres?: string
  apellidos?: string
  dni?: string
  movil?: string
  direccion?: string
  rol?: string
  estado?: string
  tipo_asignacion_horaria?: string
  sueldo_base?: string
  usuario?: string
}

type UsuariosApiResponse =
  | UsuarioApi[]
  | {
      results?: UsuarioApi[]
    }

export type UsuarioListItem = {
  id: number | string
  userId?: number
  personaId?: number
  nombres: string
  apellidos: string
  nombreCompleto: string
  dni: string
  movil: string
  direccion: string
  rol: string
  estado: string
  tipoAsignacionHoraria: string
  sueldoBase: string
  usuario: string
}

export type UsuarioFormData = {
  dni: string
  nombres: string
  apellidos: string
  movil: string
  direccion: string
  rol: string
  tipo_asignacion_horaria: string
  sueldo_base?: string
  estado: string
  usuario: string
  password?: string
}

type UsuariosCacheRecord = {
  savedAt: number
  data: UsuarioListItem[]
}

function mapUsuarioApiToListItem(usuario: UsuarioApi, index: number): UsuarioListItem {
  const id = usuario.id_persona ?? usuario.id ?? `row-${index}`
  const userId = typeof usuario.id === 'number' ? usuario.id : undefined
  const personaId = typeof usuario.id_persona === 'number' ? usuario.id_persona : undefined
  const nombres = usuario.nombres || ''
  const apellidos = usuario.apellidos || ''
  const nombreCompleto = `${nombres} ${apellidos}`.trim()

  return {
    id,
    userId,
    personaId,
    nombres,
    apellidos,
    nombreCompleto: nombreCompleto || usuario.usuario || 'Sin nombre',
    dni: usuario.dni || '',
    movil: usuario.movil || '',
    direccion: usuario.direccion || '',
    rol: usuario.rol || '',
    estado: usuario.estado || 'Activo',
    tipoAsignacionHoraria: usuario.tipo_asignacion_horaria || 'horas',
    sueldoBase: usuario.sueldo_base || '',
    usuario: usuario.usuario || '',
  }
}

function normalizeUsuarioPayload(body: UsuarioFormData, includePassword: boolean) {
  const usuario = body.usuario.trim()
  const password = body.password?.trim()

  return {
    dni: body.dni,
    nombres: body.nombres,
    apellidos: body.apellidos,
    movil: body.movil,
    direccion: body.direccion,
    rol: body.rol,
    tipo_asignacion_horaria: body.tipo_asignacion_horaria,
    sueldo_base: body.sueldo_base || undefined,
    estado: body.estado,
    ...(usuario ? { usuario } : {}),
    ...(includePassword && password ? { password } : {}),
  }
}

function mapUsuariosApiResponse(data: UsuariosApiResponse): UsuarioListItem[] {
  const usuarios = Array.isArray(data) ? data : data.results ?? []
  return usuarios.map((usuario, index) => mapUsuarioApiToListItem(usuario, index))
}

function getUsuariosCacheKey() {
  return `${USUARIOS_CACHE_KEY_PREFIX}:${getAuthCacheScope()}`
}

export function readUsuariosCache(): UsuarioListItem[] | null {
  try {
    const raw = localStorage.getItem(getUsuariosCacheKey())
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as Partial<UsuariosCacheRecord>

    if (!Array.isArray(parsed.data) || typeof parsed.savedAt !== 'number') {
      return null
    }

    if (Date.now() - parsed.savedAt > USUARIOS_CACHE_TTL_MS) {
      return null
    }

    return parsed.data
  } catch {
    return null
  }
}

export function writeUsuariosCache(data: UsuarioListItem[]) {
  try {
    const payload: UsuariosCacheRecord = {
      savedAt: Date.now(),
      data,
    }
    localStorage.setItem(getUsuariosCacheKey(), JSON.stringify(payload))
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

export function clearUsuariosCache() {
  try {
    localStorage.removeItem(getUsuariosCacheKey())
  } catch {
    // Ignorar errores de almacenamiento para no bloquear la UI.
  }
}

export async function listUsuarios(options?: { forceRefresh?: boolean }): Promise<UsuarioListItem[]> {
  if (!options?.forceRefresh) {
    const cached = readUsuariosCache()

    if (cached) {
      return cached
    }
  }

  const { data } = await apiClient.get<UsuariosApiResponse>('/usuarios/usuario/')
  const usuarios = mapUsuariosApiResponse(data)
  writeUsuariosCache(usuarios)
  return usuarios
}

export async function getUsuarioById(id: number | string): Promise<UsuarioListItem | null> {
  const { data } = await apiClient.get<UsuarioApi>(`/usuarios/usuario/${id}/`)

  if (!data || typeof data !== 'object') {
    return null
  }

  return mapUsuarioApiToListItem(data, 0)
}

export async function createUsuario(body: UsuarioFormData): Promise<UsuarioListItem | null> {
  const { data } = await apiClient.post<UsuarioApi>('/usuarios/usuario/', normalizeUsuarioPayload(body, true))

  if (!data || typeof data !== 'object') {
    return null
  }

  return mapUsuarioApiToListItem(data, 0)
}

export async function updateUsuario(id: number | string, body: UsuarioFormData): Promise<UsuarioListItem | null> {
  const { data } = await apiClient.put<UsuarioApi>(
    `/usuarios/usuario/${id}/`,
    normalizeUsuarioPayload(body, Boolean(body.password)),
  )

  if (!data || typeof data !== 'object') {
    return null
  }

  return mapUsuarioApiToListItem(data, 0)
}

export async function deleteUsuario(id: number | string) {
  await apiClient.delete(`/usuarios/usuario/${id}/`)
}
