import type { Loan, LoanStatus } from '../../types/loan.ts'

const PREDEFINED_LABELS: Record<string, string> = {
  HOME_LOAN: 'Home Loan',
  CAR_LOAN: 'Car Loan',
  TWO_WHEELER_LOAN: 'Two-Wheeler Loan',
  PERSONAL_LOAN: 'Personal Loan',
  BUSINESS_LOAN: 'Business Loan',
  EDUCATION_LOAN: 'Education Loan',
  GOLD_LOAN: 'Gold Loan',
  OTHER: 'Other',
}

export function formatLoanTypeLabel(type: string): string {
  const normalized = type.trim().toUpperCase()
  if (PREDEFINED_LABELS[normalized]) {
    return PREDEFINED_LABELS[normalized]
  }
  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function formatDate(dateString: string): string {
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return dateString
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(parsed)
}

export function calculateRepaymentProgress(loan: Pick<Loan, 'principalAmount' | 'currentOutstanding' | 'status'>): number {
  if (loan.status === 'closed' || loan.status === 'foreclosed') return 100
  if (loan.principalAmount <= 0) return 0
  const paidPrincipal = Math.max(0, loan.principalAmount - loan.currentOutstanding)
  return Math.min(100, Math.max(0, (paidPrincipal / loan.principalAmount) * 100))
}

export function getNextEmiDueDate(emiDueDay: number, status: LoanStatus): string | null {
  if (status === 'closed' || status === 'foreclosed') return null
  const now = new Date()
  const clampedDay = Math.min(28, Math.max(1, Math.round(emiDueDay || 1)))

  let year = now.getFullYear()
  let month = now.getMonth()
  if (clampedDay < now.getDate()) {
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }

  const mm = String(month + 1).padStart(2, '0')
  const dd = String(clampedDay).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

export function hasOverdueEmi(loan: Loan): boolean {
  return loan.status === 'active' && loan.payments.some((payment) => payment.status === 'overdue')
}

export function maskIdentifier(value: string): string {
  const trimmed = value.trim()
  if (trimmed.length <= 4) return trimmed
  return `${'•'.repeat(Math.max(4, trimmed.length - 4))}${trimmed.slice(-4)}`
}
