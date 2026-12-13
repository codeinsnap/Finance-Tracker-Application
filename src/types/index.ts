export * from './investment'
export * from './earning'
export * from './loan'
export * from './expense'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface User {
  id: string
  name: string
  email: string
  role: string
  initials: string
  location: string
  joined: string
  accountCreatedAt?: string
  avatarUrl?: string
}

export interface SummaryCard {
  label: string
  value: string
  change: string
  positive: boolean
  accent: string
}
