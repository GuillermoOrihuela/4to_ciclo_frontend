// src/services/relacionesService.ts
// Servicio para interactuar con el backend secundario (relaciones paciente-familiar)
import axios from 'axios';
import { BACKEND_2_URL } from '../urls';
import { getStoredAccessToken } from '../auth/AuthStore';
import { getJwtRol } from './jwtRolService';

export interface Relacion {
  id_relacion?: number;
  id_paciente: number;
  id_familiar: number;
  parentesco: string;
  es_responsable_emergencia?: 'SI' | 'NO';
}

export async function crearRelacion(data: Relacion) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.post(`${BACKEND_2_URL}/api/relaciones/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function actualizarRelacion(id: number, data: Relacion) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.put(`${BACKEND_2_URL}/api/relaciones/${id}/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function eliminarRelacion(id: number) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.delete(`${BACKEND_2_URL}/api/relaciones/${id}/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function getRelaciones() {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.get(`${BACKEND_2_URL}/api/relaciones/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}
