import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
} from 'lucide-react'
import { useCurrency } from '../../../contexts/useCurrency.ts'
import type { LoanPayment, LoanPaymentStatus } from '../../../types/loan.ts'
import { formatDate } from '../loanUtils.ts'
import { PaymentStatusBadge } from './LoanBadges.tsx'

interface LoanPaymentHistoryProps {
  readonly payments: LoanPayment[]
  readonly isMutating: boolean
  readonly canAddPayment: boolean
  readonly onAddPayment: () => void
  readonly onEditPayment: (payment: LoanPayment) => void
  readonly onUpdatePaymentStatus: (paymentId: string, status: LoanPaymentStatus) => void
}

export function LoanPaymentHistory({
  payments,
  isMutating,
  canAddPayment,
  onAddPayment,
  onEditPayment,
  onUpdatePaymentStatus,
}: LoanPaymentHistoryProps) {
  const { formatAmount } = useCurrency()
  const sorted = [...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-300/10 dark:text-amber-300">
            <CalendarClock size={18} />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Payment history & EMI schedule
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All monthly EMIs, prepayments, and late fees tracked under this single loan facility.
            </p>
          </div>
        </div>

        {canAddPayment && (
          <button
            type="button"
            onClick={onAddPayment}
            disabled={isMutating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Plus size={14} />
            Add payment
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No EMI payments recorded for this loan yet.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-100 lg:block dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">EMI Amount</th>
                  <th className="px-4 py-3">Principal / Interest</th>
                  <th className="px-4 py-3">Mode & Ref</th>
                  <th className="px-4 py-3">Running Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sorted.map((payment) => (
                  <tr
                    key={payment.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-slate-200">
                      <p>{formatDate(payment.paymentDate)}</p>
                      {payment.notes && (
                        <p className="mt-0.5 max-w-44 truncate text-xs font-normal text-slate-400">
                          {payment.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-950 dark:text-white">
                        {formatAmount(payment.emiAmount)}
                      </p>
                      {payment.lateFee !== undefined && payment.lateFee > 0 && (
                        <p className="mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                          +{formatAmount(payment.lateFee)} late fee
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {payment.principalComponent !== undefined ||
                      payment.interestComponent !== undefined ? (
                        <div>
                          <p>P: {formatAmount(payment.principalComponent ?? 0)}</p>
                          <p>I: {formatAmount(payment.interestComponent ?? 0)}</p>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{payment.paymentMode}</p>
                      {payment.transactionReference && (
                        <p className="mt-0.5 text-slate-400">{payment.transactionReference}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                      {payment.outstandingAfterPayment !== undefined
                        ? formatAmount(payment.outstandingAfterPayment)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {payment.status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(payment.id, 'paid')}
                            disabled={isMutating}
                            title="Mark as Paid"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-400/10 dark:text-emerald-300"
                          >
                            <CheckCircle2 size={12} />
                            Paid
                          </button>
                        )}
                        {payment.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(payment.id, 'overdue')}
                            disabled={isMutating}
                            title="Mark as Overdue"
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-400/10 dark:text-rose-300"
                          >
                            <AlertTriangle size={12} />
                            Overdue
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditPayment(payment)}
                          disabled={isMutating}
                          title="Edit payment / add late fee"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {sorted.map((payment) => (
              <div
                key={payment.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatAmount(payment.emiAmount)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(payment.paymentDate)} · {payment.paymentMode}
                    </p>
                  </div>
                  <PaymentStatusBadge status={payment.status} />
                </div>

                {(payment.principalComponent !== undefined ||
                  payment.outstandingAfterPayment !== undefined ||
                  (payment.lateFee ?? 0) > 0) && (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {payment.principalComponent !== undefined && (
                      <span>
                        P: {formatAmount(payment.principalComponent)} · I:{' '}
                        {formatAmount(payment.interestComponent ?? 0)}
                      </span>
                    )}
                    {payment.outstandingAfterPayment !== undefined && (
                      <span className="text-right font-medium text-slate-700 dark:text-slate-300">
                        Bal: {formatAmount(payment.outstandingAfterPayment)}
                      </span>
                    )}
                    {payment.lateFee !== undefined && payment.lateFee > 0 && (
                      <span className="text-rose-600 dark:text-rose-400">
                        Late fee: {formatAmount(payment.lateFee)}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  {payment.status !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => onUpdatePaymentStatus(payment.id, 'paid')}
                      disabled={isMutating}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    >
                      <CheckCircle2 size={12} />
                      Mark Paid
                    </button>
                  )}
                  {payment.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdatePaymentStatus(payment.id, 'overdue')}
                      disabled={isMutating}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-400/10 dark:text-rose-300"
                    >
                      <AlertTriangle size={12} />
                      Overdue
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditPayment(payment)}
                    disabled={isMutating}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
