import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { User } from '../../types'

const AUTH_STORAGE_KEY = 'finance-auth'

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isInitializing: boolean
  accessToken: string | null
  refreshToken: string | null
}

interface PersistedAuth {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
}

function readStoredAuth(): AuthState {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAuth>
      if (parsed.accessToken && parsed.refreshToken) {
        return {
          user: parsed.user ?? null,
          isAuthenticated: true,
          isInitializing: true,
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken,
        }
      }
    }
  } catch {
    // Ignore corrupted storage and start signed out
  }
  return {
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    accessToken: null,
    refreshToken: null,
  }
}

function persistAuth(state: AuthState) {
  try {
    const payload: PersistedAuth = {
      user: state.user,
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Keep in-memory session usable when storage is restricted
  }
}

const initialState: AuthState = readStoredAuth()

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: User; accessToken: string; refreshToken: string }>,
    ) => {
      state.user = action.payload.user
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
      state.isAuthenticated = true
      state.isInitializing = false
      persistAuth(state)
    },
    setTokens: (
      state,
      action: PayloadAction<{ accessToken: string; refreshToken: string }>,
    ) => {
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
      state.isAuthenticated = true
      persistAuth(state)
    },
    setAuthInitializing: (state, action: PayloadAction<boolean>) => {
      state.isInitializing = action.payload
    },
    updateProfile: (state, action: PayloadAction<User>) => {
      state.user = action.payload
      if (state.isAuthenticated) {
        persistAuth(state)
      }
    },
    logout: (state) => {
      state.user = null
      state.isAuthenticated = false
      state.isInitializing = false
      state.accessToken = null
      state.refreshToken = null
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY)
      } catch {
        // Ignore storage errors
      }
    },
  },
})

export const { setCredentials, setTokens, setAuthInitializing, updateProfile, logout } =
  authSlice.actions
export default authSlice.reducer
