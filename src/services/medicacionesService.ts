import axios from 'axios'
import { BACKEND_2_URL } from '../urls'
import { getStoredAccessToken } from '../auth/AuthStore'
import { getJwtRol } from './jwtRolService'

export type TipoMedicacion = 'Pastilla' | 'Jarabe' | 'Inyectable' | 'Crema'
export type ViaAdministracion = 'Oral' | 'Topica' | 'IV'

export interface MedicacionPaciente {
  id_medicacion?: number
  id_paciente: number
  id_receta?: number | null
  nombre_medicamento: string
  tipo: TipoMedicacion
  dosis: string
  frecuencia: string
  via_administracion: ViaAdministracion
  horarios_aplicacion: string
  duracion_dias: number
  cantidad_disponible: string
  unidad_medida: string
  proveedor_o_familiar: string
  fecha_ingreso: string
  fecha_vencimiento?: string | null
  lote?: string | null
  observaciones?: string | null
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

export async function getMedicaciones() {
  const headers = await getAuthHeaders()
  return axios.get<MedicacionPaciente[]>(`${BACKEND_2_URL}/api/medicacion/medicaciones/`, { headers })
}

export async function crearMedicacion(data: MedicacionPaciente) {
  const headers = await getAuthHeaders()
  return axios.post<MedicacionPaciente>(`${BACKEND_2_URL}/api/medicacion/medicaciones/`, data, { headers })
}

export async function actualizarMedicacion(id: number, data: MedicacionPaciente) {
  const headers = await getAuthHeaders()
  return axios.put<MedicacionPaciente>(`${BACKEND_2_URL}/api/medicacion/medicaciones/${id}/`, data, { headers })
}

export async function eliminarMedicacion(id: number) {
  const headers = await getAuthHeaders()
  return axios.delete<void>(`${BACKEND_2_URL}/api/medicacion/medicaciones/${id}/`, { headers })
}
