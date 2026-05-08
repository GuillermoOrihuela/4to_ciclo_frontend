// src/services/jwtRolService.ts
// Servicio para obtener el JWT personalizado (payload con rol) del backend 1
import { BACKEND_1_URL } from '../urls'
import axios from 'axios'

export async function getJwtRol(accessToken: string): Promise<string> {
  const response = await axios.post(
    `${BACKEND_1_URL}/usuarios/auth/jwt-rol/`,
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  )
  // El token personalizado viene en response.data.token
  return response.data.token
}
