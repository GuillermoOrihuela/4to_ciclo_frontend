import { apiClient } from '../auth/httpClient'

export type ChangePasswordPayload = {
  current_password: string
  new_password: string
  confirm_new_password: string
}

type ChangePasswordResponse = {
  detail?: string
}

export async function changePassword(payload: ChangePasswordPayload): Promise<string> {
  const { data } = await apiClient.post<ChangePasswordResponse>('/usuarios/auth/change-password/', payload)
  return data.detail ?? 'Password actualizada correctamente.'
}
