export const PREDEFINED_EXPENSE_CATEGORIES = [
  'RENT_HOUSING',
  'FOOD_GROCERIES',
  'UTILITIES',
  'TRANSPORTATION',
  'ENTERTAINMENT',
  'HEALTHCARE',
  'EDUCATION',
  'SHOPPING',
  'SUBSCRIPTIONS',
  'INSURANCE',
  'TRAVEL',
  'PERSONAL_CARE',
  'MISCELLANEOUS',
] as const

export type PredefinedExpenseCategory = (typeof PREDEFINED_EXPENSE_CATEGORIES)[number]

export type ExpenseCategory = PredefinedExpenseCategory | (string & {})

export const EXPENSE_PAYMENT_MODES = [
  'UPI',
  'Cash',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
  'Other',
] as const

export type ExpensePaymentMode = (typeof EXPENSE_PAYMENT_MODES)[number]

export const EXPENSE_FREQUENCIES = ['one-time', 'weekly', 'monthly', 'yearly'] as const

export type ExpenseFrequency = (typeof EXPENSE_FREQUENCIES)[number]

export const EXPENSE_STATUSES = ['paid', 'pending'] as const

export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number]

export interface Expense {
  id: string
  title: string
  amount: number
  date: string
  category: ExpenseCategory
  subcategory?: string
  paymentMode: ExpensePaymentMode
  isRecurring: boolean
  frequency: ExpenseFrequency
  merchant?: string
  notes?: string
  tags: string[]
  status: ExpenseStatus
  createdAt: string
  updatedAt: string
}

export interface ExpenseMonthGroup {
  monthKey: string
  label: string
  totalAmount: number
  count: number
  items: Expense[]
}

export interface HighestCategoryMetric {
  category: string
  amount: number
  percentage: number
}

export interface ExpenseSummary {
  thisMonthTotal: number
  lastMonthTotal: number
  averageMonthlyExpense: number
  highestCategory: HighestCategoryMetric | null
  totalFilteredAmount: number
  totalCount: number
  monthCount: number
}

export interface ExpenseFilters {
  category?: string
  paymentMode?: ExpensePaymentMode | 'ALL'
  recurring?: 'ALL' | 'recurring' | 'one-time'
  dateFrom?: string
  dateTo?: string
  search?: string
}

export interface ExpenseListResponse {
  items: Expense[]
  months: ExpenseMonthGroup[]
  summary: ExpenseSummary
  availableCategories: string[]
}

export interface ExpenseCategoriesResponse {
  predefined: PredefinedExpenseCategory[]
  custom: string[]
  all: string[]
}

export type CreateExpensePayload = Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateExpensePayload = Partial<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>
