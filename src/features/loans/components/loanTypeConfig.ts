import {
  Bike,
  Briefcase,
  Car,
  Coins,
  GraduationCap,
  HandCoins,
  Home,
  Tag,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import {
  PREDEFINED_LOAN_TYPES,
  type LoanPaymentStatus,
  type LoanStatus,
  type PredefinedLoanType,
} from '../../../types/loan.ts'
import { formatLoanTypeLabel } from '../loanUtils.ts'

export interface LoanTypeMeta {
  type: string
  label: string
  description: string
  isCustom: boolean
  icon: LucideIcon
  badgeClass: string
  iconBgClass: string
}

const PREDEFINED_TYPE_META: Record<PredefinedLoanType, LoanTypeMeta> = {
  HOME_LOAN: {
    type: 'HOME_LOAN',
    label: 'Home Loan',
    description: 'Residential housing mortgage and property financing',
    isCustom: false,
    icon: Home,
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    iconBgClass: 'bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
  },
  CAR_LOAN: {
    type: 'CAR_LOAN',
    label: 'Car Loan',
    description: 'Four-wheeler auto financing and EMI schedule',
    isCustom: false,
    icon: Car,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    iconBgClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  TWO_WHEELER_LOAN: {
    type: 'TWO_WHEELER_LOAN',
    label: 'Two-Wheeler Loan',
    description: 'Motorcycle or scooter financing',
    isCustom: false,
    icon: Bike,
    badgeClass: 'bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300',
    iconBgClass: 'bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300',
  },
  PERSONAL_LOAN: {
    type: 'PERSONAL_LOAN',
    label: 'Personal Loan',
    description: 'Unsecured personal term credit',
    isCustom: false,
    icon: Wallet,
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    iconBgClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  },
  BUSINESS_LOAN: {
    type: 'BUSINESS_LOAN',
    label: 'Business Loan',
    description: 'Working capital and commercial expansion loans',
    isCustom: false,
    icon: Briefcase,
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
    iconBgClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300',
  },
  EDUCATION_LOAN: {
    type: 'EDUCATION_LOAN',
    label: 'Education Loan',
    description: 'Academic tuition and student financing',
    isCustom: false,
    icon: GraduationCap,
    badgeClass: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300',
    iconBgClass: 'bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
  },
  GOLD_LOAN: {
    type: 'GOLD_LOAN',
    label: 'Gold Loan',
    description: 'Loan secured against gold assets',
    isCustom: false,
    icon: Coins,
    badgeClass: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-300',
    iconBgClass: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-300',
  },
  OTHER: {
    type: 'OTHER',
    label: 'Other',
    description: 'General credit facility',
    isCustom: false,
    icon: HandCoins,
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    iconBgClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
}

const CUSTOM_PALETTE = [
  {
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
    iconBgClass: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
  },
  {
    badgeClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300',
    iconBgClass: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300',
  },
] as const

function hashType(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

export function isPredefinedLoanType(type: string): type is PredefinedLoanType {
  return (PREDEFINED_LOAN_TYPES as readonly string[]).includes(type.trim().toUpperCase())
}

export function getLoanTypeMeta(type: string): LoanTypeMeta {
  const normalized = type.trim().toUpperCase()
  if (isPredefinedLoanType(normalized)) {
    return PREDEFINED_TYPE_META[normalized]
  }
  const palette = CUSTOM_PALETTE[hashType(normalized) % CUSTOM_PALETTE.length]
  return {
    type: normalized,
    label: formatLoanTypeLabel(normalized),
    description: 'Custom loan category',
    isCustom: true,
    icon: Tag,
    ...palette,
  }
}

export const LOAN_STATUS_META: Record<
  LoanStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  active: {
    label: 'Active',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  closed: {
    label: 'Closed',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    dotClass: 'bg-slate-400',
  },
  foreclosed: {
    label: 'Foreclosed',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    dotClass: 'bg-sky-500',
  },
  defaulted: {
    label: 'Defaulted',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
    dotClass: 'bg-rose-500',
  },
}

export const PAYMENT_STATUS_META: Record<
  LoanPaymentStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  paid: {
    label: 'Paid',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
  overdue: {
    label: 'Overdue',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
    dotClass: 'bg-rose-500',
  },
  'partially-paid': {
    label: 'Partially Paid',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    dotClass: 'bg-sky-500',
  },
}
