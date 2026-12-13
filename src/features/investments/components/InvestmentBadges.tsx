import { Repeat } from 'lucide-react'
import type { InvestmentStatus, InvestmentType } from '../../../types/investment.ts'
import { INVESTMENT_STATUS_META, INVESTMENT_TYPE_META } from './investmentTypeConfig.ts'

export function InvestmentTypeBadge({ type }: Readonly<{ type: InvestmentType }>) {
  const meta = INVESTMENT_TYPE_META[type]
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      <Icon size={12} />
      {meta.shortLabel}
    </span>
  )
}

export function InvestmentStatusBadge({ status }: Readonly<{ status: InvestmentStatus }>) {
  const meta = INVESTMENT_STATUS_META[status]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

export function MonthlyRecurringBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300">
      <Repeat size={10} />
      Monthly
    </span>
  )
}
