import type { ExpenseFrequency } from '../../types/expense.ts'

const PREDEFINED_CATEGORY_LABELS: Record<string, string> = {
  RENT_HOUSING: 'Rent & Housing',
  FOOD_GROCERIES: 'Food & Groceries',
  UTILITIES: 'Utilities',
  TRANSPORTATION: 'Transportation',
  ENTERTAINMENT: 'Entertainment',
  HEALTHCARE: 'Healthcare',
  EDUCATION: 'Education',
  SHOPPING: 'Shopping',
  SUBSCRIPTIONS: 'Subscriptions',
  INSURANCE: 'Insurance',
  TRAVEL: 'Travel',
  PERSONAL_CARE: 'Personal Care',
  MISCELLANEOUS: 'Miscellaneous',
}

export function formatExpenseCategoryLabel(category: string): string {
  const normalized = category.trim().toUpperCase()
  if (PREDEFINED_CATEGORY_LABELS[normalized]) {
    return PREDEFINED_CATEGORY_LABELS[normalized]
  }
  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function formatFrequencyLabel(frequency: ExpenseFrequency): string {
  switch (frequency) {
    case 'one-time':
      return 'One-time'
    case 'weekly':
      return 'Weekly'
    case 'monthly':
      return 'Monthly'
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

export function formatShortDay(dateString: string): string {
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return dateString
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
  }).format(parsed)
}
