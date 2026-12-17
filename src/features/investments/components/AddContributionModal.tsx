import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../../services/apiError.ts'
import type { AddContributionPayload } from '../../../types/investment.ts'

interface AddContributionModalProps {
  readonly isOpen: boolean
  readonly investmentName: string
  readonly defaultAmount?: number
  readonly onClose: () => void
  readonly onSubmit: (payload: AddContributionPayload) => Promise<void>
}

function AddContributionForm({
  investmentName,
  defaultAmount,
  onClose,
  onSubmit,
}: Omit<AddContributionModalProps, 'isOpen'>) {
  const [amount, setAmount] = useState(() => (defaultAmount ? String(defaultAmount) : ''))
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid positive contribution amount.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        amount: parsedAmount,
        date,
        note: note.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to add contribution.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DialogPanel className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            Record deposit
          </p>
          <DialogTitle className="mt-1 font-display text-lg font-semibold text-slate-950 dark:text-white">
            Add contribution
          </DialogTitle>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{investmentName}</p>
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
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Contribution amount (INR)
          </span>
          <input
            required
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="10000"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Contribution date
          </span>
          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Note (optional)
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Monthly SIP installment or top-up"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
            Record contribution
          </button>
        </div>
      </form>
    </DialogPanel>
  )
}

export function AddContributionModal({
  isOpen,
  investmentName,
  defaultAmount,
  onClose,
  onSubmit,
}: AddContributionModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        {isOpen && (
          <AddContributionForm
            investmentName={investmentName}
            defaultAmount={defaultAmount}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </div>
    </Dialog>
  )
}
