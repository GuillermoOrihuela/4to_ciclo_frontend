// src/services/historiasClinicasService.ts
// Servicio para interactuar con el backend de historias clínicas
import axios from 'axios';
import { BACKEND_2_URL } from '../urls';
import { getStoredAccessToken } from '../auth/AuthStore';
import { getJwtRol } from './jwtRolService';

export interface HistoriaClinica {
  id_historia?: number;
  id_paciente: number;
  diagnostico_inicial: string;
  alergias: string;
  tratamiento_actual: string;
  nutricion_asignada: string;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

export async function crearHistoriaClinica(data: HistoriaClinica) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.post(`${BACKEND_2_URL}/api/clinico/historias_clinicas/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function actualizarHistoriaClinica(id: number, data: HistoriaClinica) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.put(`${BACKEND_2_URL}/api/clinico/historias_clinicas/${id}/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function eliminarHistoriaClinica(id: number) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.delete(`${BACKEND_2_URL}/api/clinico/historias_clinicas/${id}/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function getHistoriasClinicas() {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.get(`${BACKEND_2_URL}/api/clinico/historias_clinicas/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}
