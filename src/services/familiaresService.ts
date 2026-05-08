// src/services/familiaresService.ts
// Servicio para interactuar con el backend secundario (familiares)
import axios from 'axios';
import { BACKEND_2_URL } from '../urls';
import { getStoredAccessToken } from '../auth/AuthStore';
import { getJwtRol } from './jwtRolService';
import type { Familiar } from '../admin/pages/AdminFamiliaresPage';

// Obtener todos los familiares
export async function getFamiliares() {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.get(`${BACKEND_2_URL}/api/familiares/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

// Crear un nuevo familiar
export async function createFamiliar(data: Omit<Familiar, 'id_familiar'>) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.post(`${BACKEND_2_URL}/api/familiares/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

// Actualizar un familiar existente
export async function updateFamiliar(id: number | string, data: Partial<Familiar>) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.put(`${BACKEND_2_URL}/api/familiares/${id}/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

// Eliminar un familiar
export async function deleteFamiliar(id: number | string) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.delete(`${BACKEND_2_URL}/api/familiares/${id}/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}
