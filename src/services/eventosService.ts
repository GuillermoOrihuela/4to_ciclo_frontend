// src/services/eventosService.ts
// Servicio para interactuar con el backend de eventos e incidentes
import axios from 'axios';
import { BACKEND_2_URL } from '../urls';
import { getStoredAccessToken } from '../auth/AuthStore';
import { getJwtRol } from './jwtRolService';

export interface Evento {
  id_evento?: number;
  id_paciente: number;
  tipo_evento: 'Caída' | 'Emergencia Médica' | 'Conflicto' | 'Otro';
  descripcion: string;
  acciones_tomadas: string;
  gravedad: 'Baja' | 'Media' | 'Alta';
  fecha_evento: string; // YYYY-MM-DD
  hora_evento: string; // HH:mm:ss
}

export async function crearEvento(data: Evento) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.post(`${BACKEND_2_URL}/api/clinico/eventos/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function actualizarEvento(id: number, data: Evento) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.put(`${BACKEND_2_URL}/api/clinico/eventos/${id}/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function eliminarEvento(id: number) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.delete(`${BACKEND_2_URL}/api/clinico/eventos/${id}/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function getEventos() {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.get(`${BACKEND_2_URL}/api/clinico/eventos/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}
