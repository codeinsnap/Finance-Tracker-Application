import {
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  FilterX,
  Plus,
  Search,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { Amount } from '../../components/ui/StatCard.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import { createNewLoan, getLoans, getLoanTypes } from '../../services/loansApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  LOAN_STATUSES,
  PREDEFINED_LOAN_TYPES,
  type CreateLoanPayload,
  type Loan,
  type LoanFilters,
  type LoanStatus,
  type LoanSummary,
} from '../../types/loan.ts'
import {
  ConsentStatusBadge,
  LoanStatusBadge,
  LoanTypeBadge,
} from './components/LoanBadges.tsx'
import { LoanFormModal } from './components/LoanFormModal.tsx'
import { getLoanTypeMeta } from './components/loanTypeConfig.ts'
import {
  calculateRepaymentProgress,
  formatDate,
  formatLoanTypeLabel,
  getNextEmiDueDate,
  hasOverdueEmi,
} from './loanUtils.ts'

const initialSummary: LoanSummary = {
  totalOutstanding: 0,
  totalMonthlyEmi: 0,
  activeCount: 0,
  overdueLoanCount: 0,
  totalLoans: 0,
}

export function LoansPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [loans, setLoans] = useState<Loan[]>([])
  const [summary, setSummary] = useState<LoanSummary>(initialSummary)
  const [availableTypes, setAvailableTypes] = useState<string[]>([...PREDEFINED_LOAN_TYPES])
  const [availableLenders, setAvailableLenders] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<LoanStatus | 'ALL'>('ALL')
  const [lenderFilter, setLenderFilter] = useState<string>('ALL')
  const [outstandingMin, setOutstandingMin] = useState('')
  const [outstandingMax, setOutstandingMax] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const hasActiveFilters =
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    lenderFilter !== 'ALL' ||
    outstandingMin !== '' ||
    outstandingMax !== '' ||
    searchQuery.trim().length > 0

  const resetFilters = () => {
    setTypeFilter('ALL')
    setStatusFilter('ALL')
    setLenderFilter('ALL')
    setOutstandingMin('')
    setOutstandingMax('')
    setSearchQuery('')
  }

  const fetchLoans = useCallback((filters: LoanFilters, signal: AbortSignal) => {
    setIsLoading(true)
    setError(null)
    Promise.all([getLoans(filters, signal), getLoanTypes(signal)])
      .then(([listRes, typesRes]) => {
        if (!signal.aborted) {
          setLoans(listRes.items)
          setSummary(listRes.summary)
          setAvailableTypes(typesRes.all)
          setAvailableLenders(listRes.availableLenders)
        }
      })
      .catch((err: unknown) => {
        if (signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load loans.'))
      })
      .finally(() => {
        if (!signal.aborted) {
          setIsLoading(false)
        }
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(
      () => {
        fetchLoans(
          {
            type: typeFilter,
            status: statusFilter,
            lender: lenderFilter,
            outstandingMin: outstandingMin !== '' ? Number(outstandingMin) : undefined,
            outstandingMax: outstandingMax !== '' ? Number(outstandingMax) : undefined,
            search: searchQuery,
          },
          controller.signal,
        )
      },
      searchQuery ? 180 : 0,
    )

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [
    typeFilter,
    statusFilter,
    lenderFilter,
    outstandingMin,
    outstandingMax,
    searchQuery,
    refreshTick,
    fetchLoans,
  ])

  const handleCreateLoan = async (payload: CreateLoanPayload) => {
    const created = await createNewLoan(payload)
    dispatch(addToast({ variant: 'success', message: `Added loan "${created.name}".` }))
    setRefreshTick((tick) => tick + 1)
    navigate(`/loans/${created.id}`)
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Liabilities"
        title="Loans"
        description="Track every loan in one place with monthly EMI payment history inside each facility."
        action={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Plus size={16} />
            Add loan
          </button>
        }
      />

      {/* Top Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-sm text-slate-400">Total outstanding</p>
          <p className="mt-3 font-display text-3xl font-semibold">
            {isLoading && loans.length === 0 ? '—' : formatAmount(summary.totalOutstanding)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Across {summary.activeCount} active {summary.activeCount === 1 ? 'loan' : 'loans'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total EMI this month</p>
          <p className="mt-3 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {isLoading && loans.length === 0 ? '—' : formatAmount(summary.totalMonthlyEmi)}
          </p>
          <p className="mt-2 text-xs text-slate-400">Monthly scheduled commitment</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Active loans</p>
          <p className="mt-3 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {isLoading && loans.length === 0 ? '—' : summary.activeCount}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Out of {summary.totalLoans} total {summary.totalLoans === 1 ? 'facility' : 'facilities'}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            summary.overdueLoanCount > 0
              ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30'
              : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <p
            className={`text-sm ${
              summary.overdueLoanCount > 0
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Overdue EMIs
          </p>
          <p
            className={`mt-3 font-display text-2xl font-semibold ${
              summary.overdueLoanCount > 0
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {isLoading && loans.length === 0 ? '—' : summary.overdueLoanCount}
          </p>
          <p
            className={`mt-2 flex items-center gap-1 text-xs ${
              summary.overdueLoanCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-400'
            }`}
          >
            {summary.overdueLoanCount > 0 ? (
              <>
                <AlertTriangle size={12} />
                {summary.overdueLoanCount === 1 ? '1 loan needs attention' : `${summary.overdueLoanCount} loans need attention`}
              </>
            ) : (
              'All EMI schedules on track'
            )}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by loan type">
            <button
              type="button"
              onClick={() => setTypeFilter('ALL')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                typeFilter === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-amber-300 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              All types
            </button>
            {availableTypes.map((typeOption) => (
              <button
                key={typeOption}
                type="button"
                onClick={() => setTypeFilter(typeOption)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  typeFilter === typeOption
                    ? 'bg-slate-900 text-white dark:bg-amber-300 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {formatLoanTypeLabel(typeOption)}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-300/10"
            >
              <FilterX size={14} />
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.9fr_0.9fr_0.85fr_0.85fr]">
          <label className="relative block">
            <span className="sr-only">Search loans</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search loan, lender, or account #..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20"
            />
          </label>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as LoanStatus | 'ALL')}
            aria-label="Filter by status"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All statuses</option>
            {LOAN_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={lenderFilter}
            onChange={(event) => setLenderFilter(event.target.value)}
            aria-label="Filter by lender"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All lenders</option>
            {availableLenders.map((lenderOpt) => (
              <option key={lenderOpt} value={lenderOpt}>
                {lenderOpt}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            value={outstandingMin}
            onChange={(event) => setOutstandingMin(event.target.value)}
            placeholder="Min outstanding"
            aria-label="Minimum outstanding amount"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />

          <input
            type="number"
            min="0"
            value={outstandingMax}
            onChange={(event) => setOutstandingMax(event.target.value)}
            placeholder="Max outstanding"
            aria-label="Maximum outstanding amount"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setRefreshTick((tick) => tick + 1)}
            className="font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loans List (One Loan = One Entry) */}
      {isLoading && loans.length === 0 ? (
        <FinanceLoader variant="section" subtitle="Loading your loan facilities & EMIs..." />
      ) : loans.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching loans found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing or adjusting your type, status, lender, or outstanding range filters.'
              : 'Add a home, vehicle, personal, or custom loan to start tracking your EMI schedule.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-amber-300 dark:text-slate-950"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-amber-300 dark:text-slate-950"
            >
              <Plus size={16} />
              Add loan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const meta = getLoanTypeMeta(loan.type)
            const Icon = meta.icon
            const progress = calculateRepaymentProgress(loan)
            const nextDue = getNextEmiDueDate(loan.emiDueDate, loan.status)
            const overdue = hasOverdueEmi(loan)

            return (
              <button
                key={loan.id}
                type="button"
                onClick={() => navigate(`/loans/${loan.id}`)}
                className="block w-full rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-300/40"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 items-start gap-4">
                    <div
                      className={`grid size-11 shrink-0 place-items-center rounded-xl ${meta.iconBgClass}`}
                    >
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <LoanTypeBadge type={loan.type} />
                        <LoanStatusBadge status={loan.status} />
                        <ConsentStatusBadge consentGiven={loan.consentGiven} />
                        {overdue && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-400/15 dark:text-rose-300">
                            <AlertTriangle size={11} />
                            Overdue EMI
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 truncate font-display text-lg font-semibold text-slate-950 dark:text-white">
                        {loan.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                        {loan.lender} · {loan.interestRate}% p.a. ({loan.interestType}) ·{' '}
                        {loan.payments.length} recorded {loan.payments.length === 1 ? 'EMI' : 'EMIs'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-4 lg:shrink-0">
                    <div>
                      <p className="text-xs text-slate-400">Outstanding</p>
                      <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
                        <Amount value={loan.currentOutstanding} />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Monthly EMI</p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                        <Amount value={loan.emiAmount} />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Next due date</p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                        {nextDue ? formatDate(nextDue) : 'Settled'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-400">Remaining</p>
                        <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          {loan.remainingTenureMonths} mo
                        </p>
                      </div>
                      <ChevronRight size={18} className="text-slate-400" />
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                    <span>Principal repaid</span>
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {progress.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        loan.status === 'closed' || loan.status === 'foreclosed'
                          ? 'bg-emerald-500'
                          : 'bg-amber-400 dark:bg-amber-300'
                      }`}
                      style={{ width: `${Math.max(2, progress)}%` }}
                    />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <LoanFormModal
        isOpen={isAddModalOpen}
        mode="create"
        availableTypes={availableTypes}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(payload) => handleCreateLoan(payload as CreateLoanPayload)}
        onCustomTypeCreated={(types) => setAvailableTypes(types)}
      />
    </div>
  )
}
