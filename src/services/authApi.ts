import type { User } from '../types'
import { apiClient } from './apiClient'

export interface AuthResponse {
  user: User
  accessToken: string
  refreshToken: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  location?: string
}

export async function loginUser(payload: LoginPayload, signal?: AbortSignal): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload, { signal })
  return data
}

export async function registerUser(
  payload: RegisterPayload,
  signal?: AbortSignal,
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', payload, { signal })
  return data
}

export async function logoutUser(
  payload: { refreshToken?: string; allDevices?: boolean } = {},
  signal?: AbortSignal,
): Promise<{ loggedOut: boolean }> {
  const { data } = await apiClient.post<{ loggedOut: boolean }>('/auth/logout', payload, {
    signal,
  })
  return data
}
