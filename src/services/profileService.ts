import { apiClient } from '../auth/httpClient'

type ProfileApiResponse = {
  id?: number
  id_persona?: number
  usuario?: string
  username?: string
  nombres?: string
  apellidos?: string
  dni?: string
  movil?: string
  direccion?: string
  rol?: string
  cv_documentado?: string | boolean | null
  dni_documento?: string | boolean | null
}

export type MyProfile = {
  id?: number
  personaId?: number
  usuario: string
  nombres: string
  apellidos: string
  dni: string
  movil: string
  direccion: string
  rol: string
  cv_documentado: string
  dni_documento: string
}

export type UpdateMyProfilePayload = Partial<Pick<MyProfile, 'movil' | 'direccion' | 'cv_documentado' | 'dni_documento'>>

function normalizeFieldValue(value: string | boolean | null | undefined) {
  if (typeof value === 'boolean') {
    return value ? 'Si' : 'No'
  }

  if (typeof value === 'string') {
    return value
  }

  return ''
}

function mapProfileApiResponse(data: ProfileApiResponse): MyProfile {
  return {
    id: data.id,
    personaId: data.id_persona,
    usuario: data.usuario || data.username || '',
    nombres: data.nombres || '',
    apellidos: data.apellidos || '',
    dni: data.dni || '',
    movil: data.movil || '',
    direccion: data.direccion || '',
    rol: data.rol || '',
    cv_documentado: normalizeFieldValue(data.cv_documentado),
    dni_documento: normalizeFieldValue(data.dni_documento),
  }
}

export async function getMyProfile() {
  const { data } = await apiClient.get<ProfileApiResponse>('/usuarios/usuario/mi_perfil/')
  return mapProfileApiResponse(data)
}

export async function updateMyProfile(payload: UpdateMyProfilePayload) {
  const { data } = await apiClient.patch<ProfileApiResponse>('/usuarios/usuario/mi_perfil/', payload)
  return mapProfileApiResponse(data)
}