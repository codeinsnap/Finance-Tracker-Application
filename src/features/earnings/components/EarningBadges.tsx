import { Repeat } from 'lucide-react'
import type { EarningFrequency, EarningStatus } from '../../../types/earning.ts'
import { formatFrequencyLabel } from '../earningUtils.ts'
import { EARNING_STATUS_META, getEarningTypeMeta } from './earningTypeConfig.ts'

export function EarningTypeBadge({ type }: Readonly<{ type: string }>) {
  const meta = getEarningTypeMeta(type)
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      <Icon size={12} />
      {meta.label}
      {meta.isCustom && (
        <span className="rounded bg-black/5 px-1 py-0.2 text-[10px] font-medium dark:bg-white/10">
          Custom
        </span>
      )}
    </span>
  )
}

export function EarningStatusBadge({ status }: Readonly<{ status: EarningStatus }>) {
  const meta = EARNING_STATUS_META[status]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

export function RecurringFrequencyBadge({ frequency }: Readonly<{ frequency: EarningFrequency }>) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300">
      <Repeat size={10} />
      {formatFrequencyLabel(frequency)}
    </span>
  )
}
