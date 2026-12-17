import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../../services/apiError.ts'
import {
  LOAN_PAYMENT_MODES,
  LOAN_PAYMENT_STATUSES,
  type CreateLoanPaymentPayload,
  type LoanPayment,
  type LoanPaymentStatus,
} from '../../../types/loan.ts'

interface LoanPaymentModalProps {
  readonly isOpen: boolean
  readonly loanName: string
  readonly defaultEmiAmount: number
  readonly initialPayment?: LoanPayment | null
  readonly onClose: () => void
  readonly onSubmit: (payload: CreateLoanPaymentPayload) => Promise<void>
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20'

function LoanPaymentModalContent({
  loanName,
  defaultEmiAmount,
  initialPayment,
  onClose,
  onSubmit,
}: Omit<LoanPaymentModalProps, 'isOpen'>) {
  const [paymentDate, setPaymentDate] = useState(
    () => initialPayment?.paymentDate ?? new Date().toISOString().slice(0, 10),
  )
  const [emiAmount, setEmiAmount] = useState(() =>
    String(initialPayment?.emiAmount ?? defaultEmiAmount),
  )
  const [principalComponent, setPrincipalComponent] = useState(() =>
    initialPayment?.principalComponent !== undefined ? String(initialPayment.principalComponent) : '',
  )
  const [interestComponent, setInterestComponent] = useState(() =>
    initialPayment?.interestComponent !== undefined ? String(initialPayment.interestComponent) : '',
  )
  const [status, setStatus] = useState<LoanPaymentStatus>(
    () => initialPayment?.status ?? 'paid',
  )
  const [paymentMode, setPaymentMode] = useState(
    () => initialPayment?.paymentMode ?? 'auto-debit',
  )
  const [transactionReference, setTransactionReference] = useState(
    () => initialPayment?.transactionReference ?? '',
  )
  const [lateFee, setLateFee] = useState(() =>
    initialPayment?.lateFee !== undefined ? String(initialPayment.lateFee) : '0',
  )
  const [notes, setNotes] = useState(() => initialPayment?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const parsedEmi = Number(emiAmount)
    if (!Number.isFinite(parsedEmi) || parsedEmi <= 0) {
      setError('Payment amount must be greater than zero.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        paymentDate,
        emiAmount: parsedEmi,
        principalComponent: principalComponent !== '' ? Number(principalComponent) : undefined,
        interestComponent: interestComponent !== '' ? Number(interestComponent) : undefined,
        status,
        paymentMode,
        transactionReference: transactionReference.trim() || undefined,
        lateFee: lateFee !== '' ? Number(lateFee) : 0,
        notes: notes.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save payment.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DialogPanel className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            EMI Schedule
          </p>
          <DialogTitle className="mt-1 font-display text-lg font-semibold text-slate-950 dark:text-white">
            {initialPayment ? 'Update EMI payment' : 'Record EMI / prepayment'}
          </DialogTitle>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{loanName}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Payment date
            </span>
            <input
              required
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              EMI / Payment amount (INR)
            </span>
            <input
              required
              type="number"
              min="1"
              step="any"
              value={emiAmount}
              onChange={(e) => setEmiAmount(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Principal component (optional)
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={principalComponent}
              onChange={(e) => setPrincipalComponent(e.target.value)}
              placeholder="Auto-applies full amount if blank"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Interest component (optional)
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={interestComponent}
              onChange={(e) => setInterestComponent(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Status
            </span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LoanPaymentStatus)}
              className={inputClass}
            >
              {LOAN_PAYMENT_STATUSES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt
                    .split('-')
                    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                    .join(' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Payment mode
            </span>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className={inputClass}
            >
              {LOAN_PAYMENT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Late fee (INR)
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={lateFee}
              onChange={(e) => setLateFee(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Transaction reference (optional)
            </span>
            <input
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="NACH / UTR ref"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Notes (optional)
          </span>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Monthly installment, part-prepayment, or late fee remarks"
            className={inputClass}
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            {isSubmitting && <LoaderCircle size={15} className="animate-spin" />}
            {initialPayment ? 'Update payment' : 'Record payment'}
          </button>
        </div>
      </form>
    </DialogPanel>
  )
}

export function LoanPaymentModal({
  isOpen,
  loanName,
  defaultEmiAmount,
  initialPayment,
  onClose,
  onSubmit,
}: LoanPaymentModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-4">
        <div className="flex min-h-full items-center justify-center">
          {isOpen && (
            <LoanPaymentModalContent
              key={initialPayment?.id ?? 'new-payment'}
              loanName={loanName}
              defaultEmiAmount={defaultEmiAmount}
              initialPayment={initialPayment}
              onClose={onClose}
              onSubmit={onSubmit}
            />
          )}
        </div>
      </div>
    </Dialog>
  )
}
