import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  LoaderCircle,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  createNewEarning,
  deleteExistingEarning,
  getEarning,
  getEarningTypes,
  updateExistingEarning,
} from '../../services/earningsApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  PREDEFINED_EARNING_TYPES,
  type Earning,
  type EarningStatus,
  type UpdateEarningPayload,
} from '../../types/earning.ts'
import {
  EarningStatusBadge,
  EarningTypeBadge,
  RecurringFrequencyBadge,
} from './components/EarningBadges.tsx'
import { EarningDetailsSection } from './components/EarningDetailsSection.tsx'
import { EarningFormModal } from './components/EarningFormModal.tsx'
import { getEarningTypeMeta } from './components/earningTypeConfig.ts'
import {
  formatDate,
  formatFrequencyLabel,
  getEarningSubtitle,
  getNextExpectedDate,
} from './earningUtils.ts'

export function EarningDetailPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/earnings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to earnings
        </Link>
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          Missing earning identifier.
        </div>
      </div>
    )
  }

  return <EarningDetailContent key={id} id={id} />
}

function EarningDetailContent({ id }: Readonly<{ id: string }>) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [earning, setEarning] = useState<Earning | null>(null)
  const [availableTypes, setAvailableTypes] = useState<string[]>([...PREDEFINED_EARNING_TYPES])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([getEarning(id, controller.signal), getEarningTypes(controller.signal)])
      .then(([item, typesRes]) => {
        if (!controller.signal.aborted) {
          setEarning(item)
          setAvailableTypes(typesRes.all)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load earning.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [id, reloadTick])

  const handleEditSubmit = async (payload: UpdateEarningPayload) => {
    if (!earning) return
    setActionError(null)
    const updated = await updateExistingEarning(earning.id, payload)
    setEarning(updated)
    dispatch(addToast({ variant: 'success', message: 'Earning updated.' }))
  }

  const handleStatusToggle = async (nextStatus: EarningStatus) => {
    if (!earning || earning.status === nextStatus) return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updateExistingEarning(earning.id, { status: nextStatus })
      setEarning(updated)
      dispatch(addToast({ variant: 'success', message: `Marked as ${nextStatus}.` }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to update earning status.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDuplicate = async () => {
    if (!earning) return
    setIsMutating(true)
    setActionError(null)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const created = await createNewEarning({
        type: earning.type,
        title: `${earning.title} (Copy)`,
        amount: earning.amount,
        date: today,
        isRecurring: earning.isRecurring,
        frequency: earning.frequency,
        source: earning.source,
        notes: earning.notes,
        tags: earning.tags,
        status: 'pending',
        details: earning.details,
      })
      dispatch(addToast({ variant: 'success', message: 'Earning duplicated.' }))
      navigate(`/earnings/${created.id}`)
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to duplicate earning.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDelete = async () => {
    if (!earning) return
    setIsMutating(true)
    setActionError(null)
    try {
      await deleteExistingEarning(earning.id)
      dispatch(addToast({ variant: 'info', message: `Deleted "${earning.title}".` }))
      navigate('/earnings', { replace: true })
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to delete earning.'))
      setIsMutating(false)
      setIsDeleteOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl">
        <FinanceLoader variant="section" subtitle="Loading earning entry & history..." />
      </div>
    )
  }

  if (error || !earning) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/earnings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to earnings
        </Link>

        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} />
            {error ?? 'Earning not found'}
          </div>
          <p className="mt-2 text-sm opacity-80">
            The earning record could not be loaded or may have been deleted.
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
              to="/earnings"
              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold dark:border-rose-800"
            >
              Return to earnings
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const meta = getEarningTypeMeta(earning.type)
  const TypeIcon = meta.icon
  const isPositive = earning.amount >= 0
  const nextExpectedDate = earning.isRecurring
    ? getNextExpectedDate(earning.date, earning.frequency)
    : null

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to="/earnings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to earnings
        </Link>
      </div>

      {/* Header */}
      <header className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <div className={`grid size-12 shrink-0 place-items-center rounded-2xl ${meta.iconBgClass}`}>
            <TypeIcon size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EarningTypeBadge type={earning.type} />
              <EarningStatusBadge status={earning.status} />
              {earning.isRecurring && <RecurringFrequencyBadge frequency={earning.frequency} />}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl dark:text-white">
              {earning.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {getEarningSubtitle(earning)} · {formatDate(earning.date)}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <p
            className={`font-display text-3xl font-semibold tracking-tight ${
              earning.status === 'cancelled'
                ? 'text-slate-400 line-through'
                : isPositive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatAmount(earning.amount)}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {earning.status !== 'received' ? (
              <button
                type="button"
                onClick={() => handleStatusToggle('received')}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                Mark as received
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleStatusToggle('pending')}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300"
              >
                <Clock3 size={14} />
                Mark as pending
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

      {/* Key Information Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-xs font-medium text-slate-400">Earning amount</p>
          <p className="mt-2.5 font-display text-2xl font-semibold">
            {isPositive ? '+' : ''}
            {formatAmount(earning.amount)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">{meta.label}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Source / Platform</p>
          <p className="mt-2.5 truncate font-display text-lg font-semibold text-slate-950 dark:text-white">
            {earning.source?.trim() || 'Not specified'}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">Recorded origin</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Earning date</p>
          <p className="mt-2.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
            {formatDate(earning.date)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Status: {earning.status.charAt(0).toUpperCase() + earning.status.slice(1)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {nextExpectedDate ? 'Next expected date' : 'Schedule'}
          </p>
          <p className="mt-2.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
            {nextExpectedDate ? formatDate(nextExpectedDate) : 'One-time'}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {earning.isRecurring
              ? `Recurs ${formatFrequencyLabel(earning.frequency).toLowerCase()}`
              : 'Non-recurring income'}
          </p>
        </div>
      </section>

      {/* Type-specific details, tags, notes */}
      <EarningDetailsSection earning={earning} />

      {/* Recurring Payout / Contribution History */}
      {earning.isRecurring && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-300/10 dark:text-amber-300">
                <CalendarClock size={18} />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Recurring payout history
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {nextExpectedDate
                    ? `Next expected credit: ${formatDate(nextExpectedDate)}`
                    : 'Scheduled recurring income'}
                </p>
              </div>
            </div>
          </div>

          {earning.history && earning.history.length > 0 ? (
            <ol className="relative ml-2 space-y-4 border-l border-slate-200 pl-6 dark:border-slate-800">
              {[...earning.history]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((entry, index) => (
                  <li key={entry.id} className="relative">
                    <span
                      className={`absolute -left-[29px] top-1.5 size-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                        index === 0 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                      <div>
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          +{formatAmount(entry.amount)}
                        </p>
                        {entry.note && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {entry.note}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {formatDate(entry.date)}
                      </span>
                    </div>
                  </li>
                ))}
            </ol>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Recurring schedule is active ({formatFrequencyLabel(earning.frequency)}). Next expected credit on{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {nextExpectedDate ? formatDate(nextExpectedDate) : 'scheduled cycle'}
              </span>
              .
            </div>
          )}
        </section>
      )}

      {/* Edit Modal */}
      <EarningFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialEarning={earning}
        availableTypes={availableTypes}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(payload) => handleEditSubmit(payload as UpdateEarningPayload)}
        onCustomTypeCreated={(types) => setAvailableTypes(types)}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <DialogTitle className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Delete earning?
            </DialogTitle>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This will permanently remove{' '}
              <strong className="text-slate-800 dark:text-slate-200">{earning.title}</strong> from
              your earnings history.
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
