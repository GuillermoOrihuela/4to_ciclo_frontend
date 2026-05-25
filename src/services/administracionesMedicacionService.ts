import axios from 'axios'
import { BACKEND_2_URL } from '../urls'
import { getStoredAccessToken } from '../auth/AuthStore'
import { getJwtRol } from './jwtRolService'

export type EstadoAdministracion = 'Entregado' | 'Rechazado' | 'Omitido'

export interface AdministracionMedicacion {
  id_admin?: number
  id_medicacion: number
  id_personal_entrega?: number | null
  nombre_personal_entrega?: string | null
  fecha_hora_programada: string
  fecha_hora_real?: string | null
  cantidad_administrada: string
  estado: EstadoAdministracion
  motivo_rechazo?: string | null
}

async function getAuthHeaders() {
  const accessToken = getStoredAccessToken()

  if (!accessToken) {
    throw new Error('No autenticado')
  }

  const jwtRol = await getJwtRol(accessToken)

  return {
    Authorization: `Bearer ${jwtRol}`,
    'Content-Type': 'application/json',
  }
}

export async function getAdministraciones() {
  const headers = await getAuthHeaders()
  return axios.get<AdministracionMedicacion[]>(`${BACKEND_2_URL}/api/medicacion/administraciones/`, { headers })
}

export async function crearAdministracion(data: AdministracionMedicacion) {
  const headers = await getAuthHeaders()
  return axios.post<AdministracionMedicacion>(`${BACKEND_2_URL}/api/medicacion/administraciones/`, data, { headers })
}

export async function actualizarAdministracion(id: number, data: AdministracionMedicacion) {
  const headers = await getAuthHeaders()
  return axios.put<AdministracionMedicacion>(`${BACKEND_2_URL}/api/medicacion/administraciones/${id}/`, data, { headers })
}

export async function eliminarAdministracion(id: number) {
  const headers = await getAuthHeaders()
  return axios.delete<void>(`${BACKEND_2_URL}/api/medicacion/administraciones/${id}/`, { headers })
}
