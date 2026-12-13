export const INVESTMENT_TYPES = ['FD', 'STOCK', 'MF', 'PPF', 'NPS'] as const

export type InvestmentType = (typeof INVESTMENT_TYPES)[number]

export const INVESTMENT_STATUSES = ['active', 'matured', 'closed'] as const

export type InvestmentStatus = (typeof INVESTMENT_STATUSES)[number]

export type FDInterestPayout = 'monthly' | 'quarterly' | 'on-maturity'

export type StockExchange = 'NSE' | 'BSE'

export type MFCategory = 'equity' | 'debt' | 'hybrid' | 'elss' | 'index' | 'liquid'

export type PPFContributionFrequency = 'monthly' | 'quarterly' | 'yearly' | 'flexible'

export type NPSTier = 'Tier-I' | 'Tier-II'

export interface InvestmentContribution {
  id: string
  date: string
  amount: number
  note?: string
}

export interface FDDetails {
  bankName: string
  interestRate: number
  tenureMonths: number
  maturityDate: string
  interestPayout: FDInterestPayout
  principalAmount: number
}

export interface StockDetails {
  symbol: string
  exchange: StockExchange
  quantity: number
  averageBuyPrice: number
  currentPrice: number
  sector?: string
}

export interface MFDetails {
  schemeName: string
  fundHouse: string
  folioNumber: string
  units: number
  nav: number
  averagePurchaseNav: number
  category: MFCategory
}

export interface PPFDetails {
  accountNumber: string
  currentBalance: number
  financialYearContribution: number
  interestRate: number
  maturityDate: string
  contributionFrequency: PPFContributionFrequency
}

export interface NPSAllocation {
  equity: number
  corporate: number
  government: number
}

export interface NPSDetails {
  pran: string
  tier: NPSTier
  currentCorpus: number
  contributionAmount: number
  fundManager: string
  allocation: NPSAllocation
}

export interface InvestmentDetailsMap {
  FD: FDDetails
  STOCK: StockDetails
  MF: MFDetails
  PPF: PPFDetails
  NPS: NPSDetails
}

export interface BaseInvestment {
  id: string
  name: string
  currentValue: number
  investedAmount: number
  startDate: string
  status: InvestmentStatus
  isRecurring?: boolean
  recurringAmount?: number
  notes?: string
  contributions?: InvestmentContribution[]
  createdAt: string
  updatedAt: string
}

export type InvestmentOfType<T extends InvestmentType> = BaseInvestment & {
  type: T
  details: InvestmentDetailsMap[T]
}

export type FDInvestment = InvestmentOfType<'FD'>
export type StockInvestment = InvestmentOfType<'STOCK'>
export type MFInvestment = InvestmentOfType<'MF'>
export type PPFInvestment = InvestmentOfType<'PPF'>
export type NPSInvestment = InvestmentOfType<'NPS'>

export type Investment = FDInvestment | StockInvestment | MFInvestment | PPFInvestment | NPSInvestment

export interface InvestmentFilters {
  type?: InvestmentType | 'ALL'
  status?: InvestmentStatus | 'ALL'
  search?: string
  startDateFrom?: string
  startDateTo?: string
}

export interface InvestmentSummary {
  totalInvested: number
  totalCurrentValue: number
  totalReturns: number
  returnPercentage: number
  count: number
}

export interface InvestmentListResponse {
  items: Investment[]
  summary: InvestmentSummary
}

export type CreateInvestmentPayload = {
  [K in InvestmentType]: Omit<InvestmentOfType<K>, 'id' | 'createdAt' | 'updatedAt'>
}[InvestmentType]

export type UpdateInvestmentPayload = Partial<
  Omit<BaseInvestment, 'id' | 'createdAt' | 'updatedAt'>
> & {
  details?: Partial<InvestmentDetailsMap[InvestmentType]>
}

export interface AddContributionPayload {
  amount: number
  date: string
  note?: string
}
