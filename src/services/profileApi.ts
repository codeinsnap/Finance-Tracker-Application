import type { User } from '../types'
import { apiClient } from './apiClient'

export type ProfileUpdate = Pick<User, 'name' | 'email' | 'location'> & {
  avatarUrl?: string | null
}

export async function getProfile(signal?: AbortSignal): Promise<User> {
  const { data } = await apiClient.get<User>('/profile', { signal })
  return data
}

export async function updateProfile(update: ProfileUpdate, signal?: AbortSignal): Promise<User> {
  const { data } = await apiClient.put<User>(
    '/profile',
    {
      name: update.name.trim(),
      email: update.email.trim(),
      location: update.location.trim(),
      ...(update.avatarUrl !== undefined ? { avatarUrl: update.avatarUrl } : {}),
    },
    { signal },
  )
  return data
}
