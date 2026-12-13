import type {
  CreatorDetails,
  Earning,
  EarningFrequency,
  FreelancingDetails,
  IntradayTradingDetails,
  SalaryDetails,
} from '../../types/earning.ts'

const PREDEFINED_LABELS: Record<string, string> = {
  SALARY: 'Salary',
  INTRADAY_TRADING: 'Intraday Trading',
  FREELANCING: 'Freelancing',
  YOUTUBE: 'YouTube',
  INSTAGRAM: 'Instagram',
  OTHER: 'Other',
}

export function formatEarningTypeLabel(type: string): string {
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

export function formatFrequencyLabel(frequency: EarningFrequency): string {
  switch (frequency) {
    case 'one-time':
      return 'One-time'
    case 'weekly':
      return 'Weekly'
    case 'monthly':
      return 'Monthly'
    case 'quarterly':
      return 'Quarterly'
    case 'yearly':
      return 'Yearly'
  }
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

export function getNextExpectedDate(dateString: string, frequency: EarningFrequency): string | null {
  if (frequency === 'one-time') return null
  const base = new Date(dateString)
  if (Number.isNaN(base.getTime())) return null

  const next = new Date(base)
  switch (frequency) {
    case 'weekly':
      next.setDate(next.getDate() + 7)
      break
    case 'monthly':
      next.setMonth(next.getMonth() + 1)
      break
    case 'quarterly':
      next.setMonth(next.getMonth() + 3)
      break
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1)
      break
  }
  return next.toISOString().slice(0, 10)
}

export function getEarningSubtitle(earning: Earning): string {
  if (earning.type === 'SALARY' && earning.details) {
    const details = earning.details as SalaryDetails
    return `${details.employer} · ${details.payCycle === 'bi-weekly' ? 'Bi-weekly' : 'Monthly'}`
  }
  if (earning.type === 'INTRADAY_TRADING' && earning.details) {
    const details = earning.details as IntradayTradingDetails
    return `${details.symbol} · ${details.quantity} qty`
  }
  if (earning.type === 'FREELANCING' && earning.details) {
    const details = earning.details as FreelancingDetails
    return `${details.clientName} · ${details.projectName}`
  }
  if ((earning.type === 'YOUTUBE' || earning.type === 'INSTAGRAM') && earning.details) {
    const details = earning.details as CreatorDetails
    return `${details.platformHandle} · ${details.contentType}`
  }
  return earning.source?.trim() || formatEarningTypeLabel(earning.type)
}
