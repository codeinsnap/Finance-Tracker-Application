import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { ThemeMode } from '../../types'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  variant: ToastVariant
  title?: string
  message: string
}

interface UiState {
  sidebarCollapsed: boolean
  mobileDrawerOpen: boolean
  theme: ThemeMode
  toasts: ToastItem[]
}

const storedTheme = localStorage.getItem('finance-theme') as ThemeMode | null
const initialState: UiState = {
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  theme: storedTheme ?? 'system',
  toasts: [],
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => { state.sidebarCollapsed = !state.sidebarCollapsed },
    setMobileDrawerOpen: (state, action: PayloadAction<boolean>) => { state.mobileDrawerOpen = action.payload },
    setTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.theme = action.payload
      localStorage.setItem('finance-theme', action.payload)
    },
    addToast: (state, action: PayloadAction<Omit<ToastItem, 'id'> & { id?: string }>) => {
      const id = action.payload.id ?? `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      state.toasts = [...state.toasts.slice(-3), { ...action.payload, id }]
    },
    dismissToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload)
    },
  },
})

export const { toggleSidebar, setMobileDrawerOpen, setTheme, addToast, dismissToast } = uiSlice.actions
export default uiSlice.reducer
