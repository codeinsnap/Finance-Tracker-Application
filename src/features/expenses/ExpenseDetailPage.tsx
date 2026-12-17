import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  FileText,
  LoaderCircle,
  Tag,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  createNewExpense,
  deleteExistingExpense,
  getExpense,
  getExpenseCategories,
  updateExistingExpense,
} from '../../services/expensesApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  PREDEFINED_EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseStatus,
  type UpdateExpensePayload,
} from '../../types/expense.ts'
import {
  ExpenseCategoryBadge,
  ExpenseStatusBadge,
  RecurringExpenseBadge,
} from './components/ExpenseBadges.tsx'
import { getExpenseCategoryMeta } from './components/expenseCategoryConfig.ts'
import { ExpenseFormModal } from './components/ExpenseFormModal.tsx'
import { formatDate, formatFrequencyLabel } from './expenseUtils.ts'

export function ExpenseDetailPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/expenses"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to expenses
        </Link>
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          Missing expense identifier.
        </div>
      </div>
    )
  }

  return <ExpenseDetailContent key={id} id={id} />
}

function ExpenseDetailContent({ id }: Readonly<{ id: string }>) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [expense, setExpense] = useState<Expense | null>(null)
  const [availableCategories, setAvailableCategories] = useState<string[]>([
    ...PREDEFINED_EXPENSE_CATEGORIES,
  ])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([getExpense(id, controller.signal), getExpenseCategories(controller.signal)])
      .then(([item, catRes]) => {
        if (!controller.signal.aborted) {
          setExpense(item)
          setAvailableCategories(catRes.all)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load expense.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [id, reloadTick])

  const handleEditSubmit = async (payload: UpdateExpensePayload) => {
    if (!expense) return
    setActionError(null)
    const updated = await updateExistingExpense(expense.id, payload)
    setExpense(updated)
    dispatch(addToast({ variant: 'success', message: 'Expense updated.' }))
  }

  const handleStatusToggle = async (nextStatus: ExpenseStatus) => {
    if (!expense || expense.status === nextStatus) return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updateExistingExpense(expense.id, { status: nextStatus })
      setExpense(updated)
      dispatch(addToast({ variant: 'success', message: `Marked as ${nextStatus}.` }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to update expense status.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDuplicate = async () => {
    if (!expense) return
    setIsMutating(true)
    setActionError(null)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const created = await createNewExpense({
        title: `${expense.title} (Copy)`,
        amount: expense.amount,
        date: today,
        category: expense.category,
        subcategory: expense.subcategory,
        paymentMode: expense.paymentMode,
        isRecurring: expense.isRecurring,
        frequency: expense.frequency,
        merchant: expense.merchant,
        notes: expense.notes,
        tags: expense.tags,
        status: 'paid',
      })
      dispatch(addToast({ variant: 'success', message: 'Expense duplicated.' }))
      navigate(`/expenses/${created.id}`)
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to duplicate expense.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDelete = async () => {
    if (!expense) return
    setIsMutating(true)
    setActionError(null)
    try {
      await deleteExistingExpense(expense.id)
      dispatch(addToast({ variant: 'info', message: `Deleted "${expense.title}".` }))
      navigate('/expenses', { replace: true })
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to delete expense.'))
      setIsMutating(false)
      setIsDeleteOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <FinanceLoader variant="section" subtitle="Loading expense receipt & metadata..." />
      </div>
    )
  }

  if (error || !expense) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/expenses"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to expenses
        </Link>

        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} />
            {error ?? 'Expense not found'}
          </div>
          <p className="mt-2 text-sm opacity-80">
            The expense record could not be loaded or may have been deleted.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true)
                setError(null)
                setReloadTick((tick) => tick + 1)
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-300 dark:text-slate-950"
            >
              Retry
            </button>
            <Link
              to="/expenses"
              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold dark:border-rose-800"
            >
              Return to expenses
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const meta = getExpenseCategoryMeta(expense.category)
  const CategoryIcon = meta.icon

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/expenses"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to expenses
        </Link>
      </div>

      {/* Header */}
      <header className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <div
            className={`grid size-12 shrink-0 place-items-center rounded-2xl ${meta.iconBgClass}`}
          >
            <CategoryIcon size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ExpenseCategoryBadge category={expense.category} />
              <ExpenseStatusBadge status={expense.status} />
              {expense.isRecurring && <RecurringExpenseBadge frequency={expense.frequency} />}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl dark:text-white">
              {expense.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {expense.merchant ? `${expense.merchant} · ` : ''}
              {formatDate(expense.date)} · {expense.paymentMode}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <p className="font-display text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {formatAmount(expense.amount)}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {expense.status !== 'paid' ? (
              <button
                type="button"
                onClick={() => handleStatusToggle('paid')}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                Mark paid
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleStatusToggle('pending')}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300"
              >
                <Clock3 size={14} />
                Mark pending
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Edit3 size={14} />
              Edit
            </button>

            <button
              type="button"
              onClick={handleDuplicate}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Copy size={14} />
              Duplicate
            </button>

            <button
              type="button"
              onClick={() => setIsDeleteOpen(true)}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        </div>
      </header>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <AlertCircle size={16} />
          {actionError}
        </div>
      )}

      {/* Details Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-5 font-display text-lg font-semibold text-slate-950 dark:text-white">
          Expense details
        </h2>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Amount</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatAmount(expense.amount)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Expense date</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatDate(expense.date)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Category</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {meta.label}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Subcategory</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {expense.subcategory?.trim() || 'Not specified'}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Payment mode</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {expense.paymentMode}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Merchant / Paid to
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {expense.merchant?.trim() || 'Not specified'}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Schedule</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {expense.isRecurring ? formatFrequencyLabel(expense.frequency) : 'One-time'}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {expense.status.charAt(0).toUpperCase() + expense.status.slice(1)}
            </dd>
          </div>
        </dl>

        {/* Tags */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Tag size={13} />
            <span>Tags</span>
          </div>
          {expense.tags.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {expense.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">No tags attached.</p>
          )}
        </div>

        {/* Notes & Timestamps */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-start gap-2">
            <FileText size={14} className="mt-0.5 shrink-0 text-slate-400" />
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-300">Notes</p>
              <p className="mt-1 leading-relaxed">{expense.notes?.trim() || 'No notes added.'}</p>
            </div>
          </div>
          <div className="flex flex-col justify-end gap-1 sm:items-end">
            <span>Created: {formatDate(expense.createdAt)}</span>
            <span>Last updated: {formatDate(expense.updatedAt)}</span>
          </div>
        </div>
      </section>

      {/* Edit Modal */}
      <ExpenseFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialExpense={expense}
        availableCategories={availableCategories}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(payload) => handleEditSubmit(payload as UpdateExpensePayload)}
        onCustomCategoryCreated={(categories) => setAvailableCategories(categories)}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <DialogTitle className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Delete expense?
            </DialogTitle>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This will permanently remove{' '}
              <strong className="text-slate-800 dark:text-slate-200">{expense.title}</strong> from
              your expense records.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isMutating}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isMutating && <LoaderCircle size={15} className="animate-spin" />}
                Delete
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  )
}
