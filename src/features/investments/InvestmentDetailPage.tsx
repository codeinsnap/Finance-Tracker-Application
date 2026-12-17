import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  LoaderCircle,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  addContribution,
  deleteExistingInvestment,
  getInvestment,
  updateExistingInvestment,
} from '../../services/investmentsApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import type {
  AddContributionPayload,
  Investment,
  UpdateInvestmentPayload,
} from '../../types/investment.ts'
import { AddContributionModal } from './components/AddContributionModal.tsx'
import { ContributionTimeline } from './components/ContributionTimeline.tsx'
import {
  InvestmentStatusBadge,
  InvestmentTypeBadge,
  MonthlyRecurringBadge,
} from './components/InvestmentBadges.tsx'
import { InvestmentDetailsSection } from './components/InvestmentDetailsSection.tsx'
import { InvestmentFormModal } from './components/InvestmentFormModal.tsx'
import { INVESTMENT_TYPE_META } from './components/investmentTypeConfig.ts'
import {
  calculateAbsoluteReturn,
  calculateReturnPercentage,
  calculateXIRR,
  formatDate,
  getInvestmentSubtitle,
} from './investmentUtils.ts'

export function InvestmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/investments"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to investments
        </Link>
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          Missing investment identifier.
        </div>
      </div>
    )
  }

  return <InvestmentDetailContent key={id} id={id} />
}

function InvestmentDetailContent({ id }: Readonly<{ id: string }>) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [investment, setInvestment] = useState<Investment | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isContributionOpen, setIsContributionOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getInvestment(id, controller.signal)
      .then((item) => {
        if (!controller.signal.aborted) {
          setInvestment(item)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load investment.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [id, reloadTick])

  const handleEditSubmit = async (payload: UpdateInvestmentPayload) => {
    if (!investment) return
    setActionError(null)
    const updated = await updateExistingInvestment(investment.id, payload)
    setInvestment(updated)
    dispatch(addToast({ variant: 'success', message: 'Investment updated.' }))
  }

  const handleMarkAsMatured = async () => {
    if (!investment || investment.status === 'matured') return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updateExistingInvestment(investment.id, { status: 'matured' })
      setInvestment(updated)
      dispatch(addToast({ variant: 'success', message: 'Investment marked as matured.' }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to mark investment as matured.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDelete = async () => {
    if (!investment) return
    setIsMutating(true)
    setActionError(null)
    try {
      await deleteExistingInvestment(investment.id)
      dispatch(addToast({ variant: 'info', message: `Deleted "${investment.name}".` }))
      navigate('/investments', { replace: true })
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to delete investment.'))
      setIsMutating(false)
      setIsDeleteOpen(false)
    }
  }

  const handleAddContribution = async (payload: AddContributionPayload) => {
    if (!investment) return
    setActionError(null)
    const updated = await addContribution(investment.id, payload)
    setInvestment(updated)
    dispatch(addToast({ variant: 'success', message: 'Contribution recorded.' }))
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl">
        <FinanceLoader variant="section" subtitle="Loading investment details & XIRR timeline..." />
      </div>
    )
  }

  if (error || !investment) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/investments"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to investments
        </Link>

        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} />
            {error ?? 'Investment not found'}
          </div>
          <p className="mt-2 text-sm opacity-80">
            The investment record could not be loaded or may have been deleted.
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
              to="/investments"
              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold dark:border-rose-800"
            >
              Return to portfolio
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const meta = INVESTMENT_TYPE_META[investment.type]
  const TypeIcon = meta.icon
  const absReturn = calculateAbsoluteReturn(investment.investedAmount, investment.currentValue)
  const pctReturn = calculateReturnPercentage(investment.investedAmount, investment.currentValue)
  const xirr = calculateXIRR(investment)
  const isPositive = absReturn >= 0
  const canAddContribution =
    investment.status === 'active' && (meta.supportsContributions || Boolean(investment.isRecurring))
  const showTimeline =
    Boolean(investment.isRecurring) ||
    (investment.contributions && investment.contributions.length > 0) ||
    investment.type === 'PPF' ||
    investment.type === 'NPS'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to="/investments"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to investments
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
              <InvestmentTypeBadge type={investment.type} />
              <InvestmentStatusBadge status={investment.status} />
              {investment.isRecurring && <MonthlyRecurringBadge />}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl dark:text-white">
              {investment.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {getInvestmentSubtitle(investment)} · Started {formatDate(investment.startDate)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canAddContribution && (
            <button
              type="button"
              onClick={() => setIsContributionOpen(true)}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
            >
              <Plus size={14} />
              Add contribution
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

          {investment.status !== 'matured' && (
            <button
              type="button"
              onClick={handleMarkAsMatured}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300 dark:hover:bg-amber-300/20"
            >
              <CheckCircle2 size={14} />
              Mark as matured
            </button>
          )}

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

      {/* Key Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-xs font-medium text-slate-400">Current value</p>
          <p className="mt-2.5 font-display text-2xl font-semibold">
            {formatAmount(investment.currentValue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">Valuation as of {formatDate(investment.updatedAt)}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Invested amount</p>
          <p className="mt-2.5 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {formatAmount(investment.investedAmount)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">Total capital deployed</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total returns</p>
          <p
            className={`mt-2.5 font-display text-2xl font-semibold ${
              isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatAmount(absReturn)}
          </p>
          <p
            className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${
              isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {isPositive ? '+' : ''}
            {pctReturn.toFixed(2)}% absolute return
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Annualized XIRR</p>
          <p
            className={`mt-2.5 font-display text-2xl font-semibold ${
              xirr === null
                ? 'text-slate-400'
                : xirr >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {xirr === null ? '—' : `${xirr >= 0 ? '+' : ''}${xirr.toFixed(2)}%`}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {xirr === null ? 'Requires >30 days holding' : 'Annualized rate of return'}
          </p>
        </div>
      </section>

      {/* Type-specific Details */}
      <InvestmentDetailsSection investment={investment} />

      {/* Timeline / Contribution History */}
      {showTimeline && (
        <ContributionTimeline
          contributions={investment.contributions ?? []}
          isRecurring={investment.isRecurring}
          canAddContribution={canAddContribution}
          onAddContribution={() => setIsContributionOpen(true)}
        />
      )}

      {/* Edit Modal */}
      <InvestmentFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialInvestment={investment}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(payload) => handleEditSubmit(payload as UpdateInvestmentPayload)}
      />

      {/* Add Contribution Modal */}
      <AddContributionModal
        isOpen={isContributionOpen}
        investmentName={investment.name}
        defaultAmount={investment.recurringAmount}
        onClose={() => setIsContributionOpen(false)}
        onSubmit={handleAddContribution}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <DialogTitle className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Delete investment?
            </DialogTitle>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This will permanently remove <strong className="text-slate-800 dark:text-slate-200">{investment.name}</strong> and its contribution history from your portfolio.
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
