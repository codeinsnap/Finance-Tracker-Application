import {
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  MoreHorizontal,
  Plane,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  PREDEFINED_EXPENSE_CATEGORIES,
  type ExpenseStatus,
  type PredefinedExpenseCategory,
} from '../../../types/expense.ts'
import { formatExpenseCategoryLabel } from '../expenseUtils.ts'

export interface ExpenseCategoryMeta {
  category: string
  label: string
  isCustom: boolean
  icon: LucideIcon
  badgeClass: string
  iconBgClass: string
}

const PREDEFINED_CATEGORY_META: Record<PredefinedExpenseCategory, ExpenseCategoryMeta> = {
  RENT_HOUSING: {
    category: 'RENT_HOUSING',
    label: 'Rent & Housing',
    isCustom: false,
    icon: Home,
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    iconBgClass: 'bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
  },
  FOOD_GROCERIES: {
    category: 'FOOD_GROCERIES',
    label: 'Food & Groceries',
    isCustom: false,
    icon: ShoppingCart,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    iconBgClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  UTILITIES: {
    category: 'UTILITIES',
    label: 'Utilities',
    isCustom: false,
    icon: Zap,
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    iconBgClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  },
  TRANSPORTATION: {
    category: 'TRANSPORTATION',
    label: 'Transportation',
    isCustom: false,
    icon: Car,
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
    iconBgClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300',
  },
  ENTERTAINMENT: {
    category: 'ENTERTAINMENT',
    label: 'Entertainment',
    isCustom: false,
    icon: Film,
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
    iconBgClass: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
  },
  HEALTHCARE: {
    category: 'HEALTHCARE',
    label: 'Healthcare',
    isCustom: false,
    icon: HeartPulse,
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
    iconBgClass: 'bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300',
  },
  EDUCATION: {
    category: 'EDUCATION',
    label: 'Education',
    isCustom: false,
    icon: GraduationCap,
    badgeClass: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300',
    iconBgClass: 'bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
  },
  SHOPPING: {
    category: 'SHOPPING',
    label: 'Shopping',
    isCustom: false,
    icon: ShoppingBag,
    badgeClass: 'bg-orange-50 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300',
    iconBgClass: 'bg-orange-50 text-orange-600 dark:bg-orange-400/10 dark:text-orange-300',
  },
  SUBSCRIPTIONS: {
    category: 'SUBSCRIPTIONS',
    label: 'Subscriptions',
    isCustom: false,
    icon: Repeat,
    badgeClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300',
    iconBgClass: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300',
  },
  INSURANCE: {
    category: 'INSURANCE',
    label: 'Insurance',
    isCustom: false,
    icon: ShieldCheck,
    badgeClass: 'bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300',
    iconBgClass: 'bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300',
  },
  TRAVEL: {
    category: 'TRAVEL',
    label: 'Travel',
    isCustom: false,
    icon: Plane,
    badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300',
    iconBgClass: 'bg-blue-50 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300',
  },
  PERSONAL_CARE: {
    category: 'PERSONAL_CARE',
    label: 'Personal Care',
    isCustom: false,
    icon: Sparkles,
    badgeClass: 'bg-pink-50 text-pink-700 dark:bg-pink-400/10 dark:text-pink-300',
    iconBgClass: 'bg-pink-50 text-pink-600 dark:bg-pink-400/10 dark:text-pink-300',
  },
  MISCELLANEOUS: {
    category: 'MISCELLANEOUS',
    label: 'Miscellaneous',
    isCustom: false,
    icon: MoreHorizontal,
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    iconBgClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
}

const CUSTOM_PALETTE = [
  {
    badgeClass: 'bg-lime-50 text-lime-700 dark:bg-lime-400/10 dark:text-lime-300',
    iconBgClass: 'bg-lime-50 text-lime-700 dark:bg-lime-400/10 dark:text-lime-300',
  },
  {
    badgeClass: 'bg-purple-50 text-purple-700 dark:bg-purple-400/10 dark:text-purple-300',
    iconBgClass: 'bg-purple-50 text-purple-600 dark:bg-purple-400/10 dark:text-purple-300',
  },
] as const

function hashCategory(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

export function isPredefinedExpenseCategory(
  category: string,
): category is PredefinedExpenseCategory {
  return (PREDEFINED_EXPENSE_CATEGORIES as readonly string[]).includes(
    category.trim().toUpperCase(),
  )
}

export function getExpenseCategoryMeta(category: string): ExpenseCategoryMeta {
  const normalized = category.trim().toUpperCase()
  if (isPredefinedExpenseCategory(normalized)) {
    return PREDEFINED_CATEGORY_META[normalized]
  }
  const palette = CUSTOM_PALETTE[hashCategory(normalized) % CUSTOM_PALETTE.length]
  return {
    category: normalized,
    label: formatExpenseCategoryLabel(normalized),
    isCustom: true,
    icon: Tag,
    ...palette,
  }
}

export const EXPENSE_STATUS_META: Record<
  ExpenseStatus,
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
}
