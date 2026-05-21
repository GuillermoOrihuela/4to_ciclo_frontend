import axios from 'axios'
import { BACKEND_2_URL } from '../urls'
import { getStoredAccessToken } from '../auth/AuthStore'
import { getJwtRol } from './jwtRolService'

export type EstadoReceta = 'Activa' | 'Vencida' | 'Suspendida'

export interface RecetaPaciente {
  id_receta?: number
  id_paciente: number
  medico_prescriptor: string
  fecha_prescripcion: string
  fecha_vencimiento: string
  diagnostico_receta: string
  estado: EstadoReceta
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

export async function getRecetas() {
  const headers = await getAuthHeaders()
  return axios.get<RecetaPaciente[]>(`${BACKEND_2_URL}/api/medicacion/recetas/`, { headers })
}

export async function crearReceta(data: RecetaPaciente) {
  const headers = await getAuthHeaders()
  return axios.post<RecetaPaciente>(`${BACKEND_2_URL}/api/medicacion/recetas/`, data, { headers })
}

export async function actualizarReceta(id: number, data: RecetaPaciente) {
  const headers = await getAuthHeaders()
  return axios.put<RecetaPaciente>(`${BACKEND_2_URL}/api/medicacion/recetas/${id}/`, data, { headers })
}

export async function eliminarReceta(id: number) {
  const headers = await getAuthHeaders()
  return axios.delete<void>(`${BACKEND_2_URL}/api/medicacion/recetas/${id}/`, { headers })
}
