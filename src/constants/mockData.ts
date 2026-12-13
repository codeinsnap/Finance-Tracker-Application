import type { SummaryCard, User } from '../types'
import profileFixture from './profile.json'

export const user: User = profileFixture

export const summaryCards: SummaryCard[] = [
  { label: 'Total earned', value: '$12,480.00', change: '+8.4%', positive: true, accent: 'mint' },
  { label: 'Total spend', value: '$4,268.42', change: '-2.1%', positive: true, accent: 'coral' },
  { label: 'Total saved', value: '$8,211.58', change: '+12.6%', positive: true, accent: 'blue' },
  { label: 'Total invested', value: '$24,850.00', change: '+16.8%', positive: true, accent: 'gold' },
]
