import { ShieldAlert, ShieldCheck } from 'lucide-react'
import type { LoanPaymentStatus, LoanStatus } from '../../../types/loan.ts'
import { getLoanTypeMeta, LOAN_STATUS_META, PAYMENT_STATUS_META } from './loanTypeConfig.ts'

export function LoanTypeBadge({ type }: Readonly<{ type: string }>) {
  const meta = getLoanTypeMeta(type)
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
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

export function LoanStatusBadge({ status }: Readonly<{ status: LoanStatus }>) {
  const meta = LOAN_STATUS_META[status]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

export function PaymentStatusBadge({ status }: Readonly<{ status: LoanPaymentStatus }>) {
  const meta = PAYMENT_STATUS_META[status]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

export function ConsentStatusBadge({ consentGiven }: Readonly<{ consentGiven: boolean }>) {
  return consentGiven ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
      <ShieldCheck size={11} />
      RBI consent granted
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
      <ShieldAlert size={11} />
      No sensitive consent
    </span>
  )
}
