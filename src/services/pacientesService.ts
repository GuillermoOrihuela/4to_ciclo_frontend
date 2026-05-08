// src/services/pacientesService.ts
// Servicio para interactuar con el backend secundario (pacientes)
import axios from 'axios'
import { BACKEND_2_URL } from '../urls'
import { getStoredAccessToken } from '../auth/AuthStore';
import { getJwtRol } from './jwtRolService';

export interface Paciente {
  id_paciente?: number;
  dni: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  sexo: 'M' | 'F';
  direccion?: string;
  distrito?: string;
  ciudad?: string;
  estado_civil?: 'SOLTERO' | 'SOLTERA' | 'CASADO' | 'CASADA' | 'DIVORCIADO' | 'DIVORCIADA' | 'VIUDO' | 'VIUDA';
  estado_paciente?: 'REGISTRADO' | 'ACTIVO' | 'HOSPITALIZADO' | 'EN_TRATAMIENTO' | 'ALTA_MEDICA' | 'REFERIDO' | 'FALLECIDO' | 'INACTIVO';
}

export async function getPacientes() {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.get<Paciente[]>(`${BACKEND_2_URL}/api/pacientes/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function createPaciente(data: Paciente) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.post<Paciente>(`${BACKEND_2_URL}/api/pacientes/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
 }

export async function updatePaciente(id: number, data: Paciente) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.put<Paciente>(`${BACKEND_2_URL}/api/pacientes/${id}/`, data, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
 }

export async function deletePaciente(id: number) {
  const accessToken = getStoredAccessToken();
  if (!accessToken) throw new Error('No autenticado');
  const jwtRol = await getJwtRol(accessToken);
  return axios.delete<void>(`${BACKEND_2_URL}/api/pacientes/${id}/`, {
    headers: {
      Authorization: `Bearer ${jwtRol}`,
      'Content-Type': 'application/json',
    },
  });
 }
