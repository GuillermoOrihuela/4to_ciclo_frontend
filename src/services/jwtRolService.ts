// src/services/jwtRolService.ts
// Servicio para obtener el JWT personalizado (payload con rol) del backend 1
import { BACKEND_1_URL } from '../urls'
import axios from 'axios'

type JwtRolResponse = {
  token?: string
  jwt?: string
  access?: string
  access_token?: string
}

export async function getJwtRol(accessToken: string): Promise<string> {
  try {
    const response = await axios.post<JwtRolResponse>(
      `${BACKEND_1_URL}/usuarios/auth/jwt-rol/`,
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    )

    const jwtRol =
      response.data?.token ||
      response.data?.jwt ||
      response.data?.access ||
      response.data?.access_token

    if (typeof jwtRol === 'string' && jwtRol.trim()) {
      return jwtRol
    }
  } catch {
    // Si falla la conversion, intentamos con el access token original.
  }

  return accessToken
}
