export const PREDEFINED_EARNING_TYPES = [
  'SALARY',
  'INTRADAY_TRADING',
  'FREELANCING',
  'YOUTUBE',
  'INSTAGRAM',
  'OTHER',
] as const

export type PredefinedEarningType = (typeof PREDEFINED_EARNING_TYPES)[number]

// Allows any predefined type or user-defined custom type string while preserving autocomplete
export type EarningType = PredefinedEarningType | (string & {})

export const EARNING_STATUSES = ['received', 'pending', 'cancelled'] as const

export type EarningStatus = (typeof EARNING_STATUSES)[number]

export const EARNING_FREQUENCIES = [
  'one-time',
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
] as const

export type EarningFrequency = (typeof EARNING_FREQUENCIES)[number]

export type SalaryPayCycle = 'monthly' | 'bi-weekly'

export interface SalaryDeductions {
  tax?: number
  pf?: number
  other?: number
}

export interface SalaryDetails {
  employer: string
  payCycle: SalaryPayCycle
  grossAmount: number
  netAmount: number
  deductions?: SalaryDeductions
}

export interface IntradayTradingDetails {
  symbol: string
  quantity: number
  buyPrice: number
  sellPrice: number
  profitLoss: number
  brokerage?: number
  tradeDate: string
}

export interface FreelancingDetails {
  clientName: string
  projectName: string
  invoiceNumber?: string
  paymentMethod: string
}

export interface CreatorDetails {
  platformHandle: string
  contentType: string
  views?: number
  engagement?: string
  brand?: string
}

export type CustomEarningDetails = Record<string, string | number | boolean | undefined>

export type EarningDetails =
  | SalaryDetails
  | IntradayTradingDetails
  | FreelancingDetails
  | CreatorDetails
  | CustomEarningDetails

export interface EarningHistoryEntry {
  id: string
  date: string
  amount: number
  note?: string
}

export interface BaseEarning {
  id: string
  type: EarningType
  title: string
  amount: number
  date: string
  isRecurring: boolean
  frequency: EarningFrequency
  source?: string
  notes?: string
  tags: string[]
  status: EarningStatus
  history?: EarningHistoryEntry[]
  createdAt: string
  updatedAt: string
}

export interface SalaryEarning extends BaseEarning {
  type: 'SALARY'
  details?: SalaryDetails
}

export interface IntradayEarning extends BaseEarning {
  type: 'INTRADAY_TRADING'
  details?: IntradayTradingDetails
}

export interface FreelancingEarning extends BaseEarning {
  type: 'FREELANCING'
  details?: FreelancingDetails
}

export interface YouTubeEarning extends BaseEarning {
  type: 'YOUTUBE'
  details?: CreatorDetails
}

export interface InstagramEarning extends BaseEarning {
  type: 'INSTAGRAM'
  details?: CreatorDetails
}

export interface CustomEarning extends BaseEarning {
  type: 'OTHER' | (string & {})
  details?: CustomEarningDetails
}

export type Earning = BaseEarning & {
  details?: EarningDetails
}

export interface EarningTypeBreakdownItem {
  type: string
  total: number
  count: number
  percentage: number
}

export interface EarningSummary {
  totalEarnings: number
  thisMonthEarnings: number
  pendingAmount: number
  receivedCount: number
  pendingCount: number
  count: number
  breakdownByType: EarningTypeBreakdownItem[]
}

export interface EarningFilters {
  type?: string
  status?: EarningStatus | 'ALL'
  recurring?: 'ALL' | 'recurring' | 'one-time'
  tag?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface EarningListResponse {
  items: Earning[]
  summary: EarningSummary
  availableTypes: string[]
  availableTags: string[]
}

export interface EarningTypesResponse {
  predefined: PredefinedEarningType[]
  custom: string[]
  all: string[]
}

export type CreateEarningPayload = Omit<BaseEarning, 'id' | 'createdAt' | 'updatedAt'> & {
  details?: EarningDetails
}

export type UpdateEarningPayload = Partial<
  Omit<BaseEarning, 'id' | 'createdAt' | 'updatedAt'>
> & {
  details?: EarningDetails
}
