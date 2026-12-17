import { apiClient } from './apiClient'

export type FinanceKind = 'earning' | 'expense' | 'investment' | 'savings' | 'loan'

export interface FinanceRecord {
  id: string
  kind: FinanceKind
  amount: number
  date: string
}

export interface DashboardGoal {
  id: string
  name: string
  kind: FinanceKind
  targetAmount: number
  isLimit?: boolean
}

export interface DashboardKpis {
  thisMonthEarnings: number
  thisMonthExpenses: number
  thisMonthSavings: number
  totalInvestmentsCurrentValue: number
  totalInvested: number
  totalInvestmentReturns: number
  totalOutstandingLoans: number
  totalMonthlyEmi: number
  netWorth: number
}

export interface DashboardData {
  records: FinanceRecord[]
  goals: DashboardGoal[]
  kpis?: DashboardKpis
}

export interface DashboardGoalUpdateItem {
  kind: FinanceKind
  name?: string
  targetAmount: number
  isLimit?: boolean
}

export async function getDashboardData(signal?: AbortSignal): Promise<DashboardData> {
  const { data } = await apiClient.get<DashboardData>('/dashboard', { signal })
  return data
}

export async function updateDashboardGoals(
  goals: DashboardGoalUpdateItem[],
  signal?: AbortSignal,
): Promise<DashboardGoal[]> {
  const { data } = await apiClient.put<{ goals: DashboardGoal[] }>(
    '/dashboard/goals',
    { goals },
    { signal },
  )
  return data.goals
}
