import {
  Briefcase,
  Camera,
  CandlestickChart,
  Laptop,
  Sparkles,
  Tag,
  Video,
  type LucideIcon,
} from 'lucide-react'
import {
  PREDEFINED_EARNING_TYPES,
  type CreatorDetails,
  type Earning,
  type EarningStatus,
  type FreelancingDetails,
  type IntradayTradingDetails,
  type PredefinedEarningType,
  type SalaryDetails,
} from '../../../types/earning.ts'
import { formatDate, formatEarningTypeLabel } from '../earningUtils.ts'

export interface EarningTypeMeta {
  type: string
  label: string
  description: string
  isCustom: boolean
  icon: LucideIcon
  badgeClass: string
  iconBgClass: string
  barClass: string
}

const PREDEFINED_TYPE_META: Record<PredefinedEarningType, EarningTypeMeta> = {
  SALARY: {
    type: 'SALARY',
    label: 'Salary',
    description: 'Regular payroll compensation and deductions',
    isCustom: false,
    icon: Briefcase,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    iconBgClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
    barClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
  INTRADAY_TRADING: {
    type: 'INTRADAY_TRADING',
    label: 'Intraday Trading',
    description: 'Same-day equity or index trades and net P&L',
    isCustom: false,
    icon: CandlestickChart,
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    iconBgClass: 'bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
    barClass: 'bg-sky-500 dark:bg-sky-400',
  },
  FREELANCING: {
    type: 'FREELANCING',
    label: 'Freelancing',
    description: 'Client contracts, retainers, and milestone invoices',
    isCustom: false,
    icon: Laptop,
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    iconBgClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    barClass: 'bg-amber-400 dark:bg-amber-300',
  },
  YOUTUBE: {
    type: 'YOUTUBE',
    label: 'YouTube',
    description: 'AdSense, memberships, and video sponsorships',
    isCustom: false,
    icon: Video,
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
    iconBgClass: 'bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300',
    barClass: 'bg-rose-500 dark:bg-rose-400',
  },
  INSTAGRAM: {
    type: 'INSTAGRAM',
    label: 'Instagram',
    description: 'Creator reels, brand collaborations, and campaigns',
    isCustom: false,
    icon: Camera,
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
    iconBgClass: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-400/10 dark:text-fuchsia-300',
    barClass: 'bg-fuchsia-500 dark:bg-fuchsia-400',
  },
  OTHER: {
    type: 'OTHER',
    label: 'Other',
    description: 'Miscellaneous rewards, refunds, or one-off income',
    isCustom: false,
    icon: Sparkles,
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    iconBgClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    barClass: 'bg-slate-500 dark:bg-slate-400',
  },
}

const CUSTOM_PALETTE = [
  {
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
    iconBgClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300',
    barClass: 'bg-indigo-500 dark:bg-indigo-400',
  },
  {
    badgeClass: 'bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300',
    iconBgClass: 'bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300',
    barClass: 'bg-teal-500 dark:bg-teal-400',
  },
  {
    badgeClass: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300',
    iconBgClass: 'bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
    barClass: 'bg-violet-500 dark:bg-violet-400',
  },
] as const

function hashType(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

export function isPredefinedEarningType(type: string): type is PredefinedEarningType {
  return (PREDEFINED_EARNING_TYPES as readonly string[]).includes(type.trim().toUpperCase())
}

export function getEarningTypeMeta(type: string): EarningTypeMeta {
  const normalized = type.trim().toUpperCase()
  if (isPredefinedEarningType(normalized)) {
    return PREDEFINED_TYPE_META[normalized]
  }
  const palette = CUSTOM_PALETTE[hashType(normalized) % CUSTOM_PALETTE.length]
  return {
    type: normalized,
    label: formatEarningTypeLabel(normalized),
    description: 'Custom earning category',
    isCustom: true,
    icon: Tag,
    ...palette,
  }
}

export const EARNING_STATUS_META: Record<
  EarningStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  received: {
    label: 'Received',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    dotClass: 'bg-slate-400',
  },
}

export interface EarningDetailField {
  key: string
  label: string
  value: string
  spanFull?: boolean
  tone?: 'positive' | 'negative' | 'neutral'
}

export function getDetailFieldsForEarning(
  earning: Earning,
  formatAmount: (amountInINR: number) => string,
): EarningDetailField[] {
  const normalized = earning.type.trim().toUpperCase()

  if (normalized === 'SALARY' && earning.details) {
    const d = earning.details as SalaryDetails
    const fields: EarningDetailField[] = [
      { key: 'employer', label: 'Employer', value: d.employer },
      {
        key: 'payCycle',
        label: 'Pay cycle',
        value: d.payCycle === 'bi-weekly' ? 'Bi-weekly' : 'Monthly',
      },
      { key: 'grossAmount', label: 'Gross amount', value: formatAmount(d.grossAmount) },
      { key: 'netAmount', label: 'Net amount', value: formatAmount(d.netAmount), tone: 'positive' },
    ]
    if (d.deductions) {
      const tax = d.deductions.tax ?? 0
      const pf = d.deductions.pf ?? 0
      const other = d.deductions.other ?? 0
      const total = tax + pf + other
      fields.push({
        key: 'deductions',
        label: 'Deductions breakdown',
        spanFull: true,
        value: `${formatAmount(total)} total (Tax ${formatAmount(tax)} · PF ${formatAmount(pf)}${other > 0 ? ` · Other ${formatAmount(other)}` : ''})`,
      })
    }
    return fields
  }

  if (normalized === 'INTRADAY_TRADING' && earning.details) {
    const d = earning.details as IntradayTradingDetails
    return [
      { key: 'symbol', label: 'Symbol / Scrip', value: d.symbol },
      { key: 'quantity', label: 'Quantity', value: `${d.quantity.toLocaleString()} units` },
      { key: 'buyPrice', label: 'Buy price', value: formatAmount(d.buyPrice) },
      { key: 'sellPrice', label: 'Sell price', value: formatAmount(d.sellPrice) },
      {
        key: 'brokerage',
        label: 'Brokerage & charges',
        value: d.brokerage !== undefined ? formatAmount(d.brokerage) : formatAmount(0),
      },
      {
        key: 'profitLoss',
        label: 'Net profit / loss',
        value: `${d.profitLoss >= 0 ? '+' : ''}${formatAmount(d.profitLoss)}`,
        tone: d.profitLoss >= 0 ? 'positive' : 'negative',
      },
      { key: 'tradeDate', label: 'Trade date', value: formatDate(d.tradeDate) },
    ]
  }

  if (normalized === 'FREELANCING' && earning.details) {
    const d = earning.details as FreelancingDetails
    return [
      { key: 'clientName', label: 'Client name', value: d.clientName },
      { key: 'projectName', label: 'Project name', value: d.projectName },
      {
        key: 'invoiceNumber',
        label: 'Invoice number',
        value: d.invoiceNumber?.trim() || 'Not invoiced',
      },
      { key: 'paymentMethod', label: 'Payment method', value: d.paymentMethod },
    ]
  }

  if ((normalized === 'YOUTUBE' || normalized === 'INSTAGRAM') && earning.details) {
    const d = earning.details as CreatorDetails
    const fields: EarningDetailField[] = [
      { key: 'platformHandle', label: 'Handle / Channel', value: d.platformHandle },
      { key: 'contentType', label: 'Content type', value: d.contentType },
    ]
    if (d.views !== undefined) {
      fields.push({ key: 'views', label: 'Views', value: d.views.toLocaleString() })
    }
    if (d.engagement) {
      fields.push({ key: 'engagement', label: 'Engagement', value: d.engagement })
    }
    if (d.brand) {
      fields.push({ key: 'brand', label: 'Brand / Campaign', value: d.brand })
    }
    return fields
  }

  if (earning.details && typeof earning.details === 'object') {
    return Object.entries(earning.details)
      .filter(([, val]) => val !== undefined && val !== '')
      .map(([key, val]) => ({
        key,
        label: formatEarningTypeLabel(key),
        value: String(val),
      }))
  }

  return []
}
