import { Repeat } from 'lucide-react'
import type { ExpenseFrequency, ExpenseStatus } from '../../../types/expense.ts'
import { formatFrequencyLabel } from '../expenseUtils.ts'
import { EXPENSE_STATUS_META, getExpenseCategoryMeta } from './expenseCategoryConfig.ts'

export function ExpenseCategoryBadge({ category }: Readonly<{ category: string }>) {
  const meta = getExpenseCategoryMeta(category)
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <Icon size={12} />
      {meta.label}
      {meta.isCustom && (
        <span className="rounded bg-black/5 px-1 text-[10px] font-medium dark:bg-white/10">
          Custom
        </span>
      )}
    </span>
  )
}

export function ExpenseStatusBadge({ status }: Readonly<{ status: ExpenseStatus }>) {
  const meta = EXPENSE_STATUS_META[status]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

export function RecurringExpenseBadge({ frequency }: Readonly<{ frequency: ExpenseFrequency }>) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300">
      <Repeat size={10} />
      {formatFrequencyLabel(frequency)}
    </span>
  )
}
