export const PREDEFINED_LOAN_TYPES = [
  'HOME_LOAN',
  'CAR_LOAN',
  'TWO_WHEELER_LOAN',
  'PERSONAL_LOAN',
  'BUSINESS_LOAN',
  'EDUCATION_LOAN',
  'GOLD_LOAN',
  'OTHER',
] as const

export type PredefinedLoanType = (typeof PREDEFINED_LOAN_TYPES)[number]

export type LoanType = PredefinedLoanType | (string & {})

export const LOAN_STATUSES = ['active', 'closed', 'foreclosed', 'defaulted'] as const

export type LoanStatus = (typeof LOAN_STATUSES)[number]

export const LOAN_INTEREST_TYPES = ['fixed', 'floating'] as const

export type LoanInterestType = (typeof LOAN_INTEREST_TYPES)[number]

export const LOAN_PAYMENT_STATUSES = ['paid', 'pending', 'overdue', 'partially-paid'] as const

export type LoanPaymentStatus = (typeof LOAN_PAYMENT_STATUSES)[number]

export const LOAN_PAYMENT_MODES = [
  'auto-debit',
  'UPI',
  'NEFT/RTGS',
  'cheque',
  'cash',
  'card',
] as const

export type LoanPaymentMode = (typeof LOAN_PAYMENT_MODES)[number] | (string & {})

export interface LoanPayment {
  id: string
  loanId: string
  paymentDate: string
  emiAmount: number
  principalComponent?: number
  interestComponent?: number
  status: LoanPaymentStatus
  paymentMode: LoanPaymentMode
  transactionReference?: string
  lateFee?: number
  notes?: string
  outstandingAfterPayment?: number
  createdAt: string
}

export interface Loan {
  id: string
  type: LoanType
  name: string
  lender: string
  loanAccountNumber?: string
  loanNumber?: string
  principalAmount: number
  currentOutstanding: number
  interestRate: number
  interestType: LoanInterestType
  emiAmount: number
  emiDueDate: number
  tenureMonths: number
  remainingTenureMonths: number
  startDate: string
  endDate: string
  status: LoanStatus
  totalPaidAmount: number
  totalInterestPaid?: number
  collateral?: string
  notes?: string
  tags: string[]
  consentGiven: boolean
  consentGivenAt: string | null
  payments: LoanPayment[]
  createdAt: string
  updatedAt: string
}

export interface LoanSummary {
  totalOutstanding: number
  totalMonthlyEmi: number
  activeCount: number
  overdueLoanCount: number
  totalLoans: number
}

export interface LoanFilters {
  type?: string
  status?: LoanStatus | 'ALL'
  lender?: string
  outstandingMin?: number
  outstandingMax?: number
  search?: string
}

export interface LoanListResponse {
  items: Loan[]
  summary: LoanSummary
  availableTypes: string[]
  availableLenders: string[]
}

export interface LoanTypesResponse {
  predefined: PredefinedLoanType[]
  custom: string[]
  all: string[]
}

export type CreateLoanPayload = Omit<
  Loan,
  'id' | 'payments' | 'createdAt' | 'updatedAt'
> & {
  payments?: Omit<LoanPayment, 'id' | 'loanId' | 'createdAt'>[]
}

export type UpdateLoanPayload = Partial<
  Omit<Loan, 'id' | 'payments' | 'createdAt' | 'updatedAt'>
>

export type CreateLoanPaymentPayload = Omit<
  LoanPayment,
  'id' | 'loanId' | 'createdAt'
>

export type UpdateLoanPaymentPayload = Partial<
  Omit<LoanPayment, 'id' | 'loanId' | 'createdAt'>
>
