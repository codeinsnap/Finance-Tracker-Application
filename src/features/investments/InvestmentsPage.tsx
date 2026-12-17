import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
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
import { createNewInvestment, getInvestments } from '../../services/investmentsApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  INVESTMENT_STATUSES,
  INVESTMENT_TYPES,
  type CreateInvestmentPayload,
  type Investment,
  type InvestmentFilters,
  type InvestmentStatus,
  type InvestmentSummary,
  type InvestmentType,
} from '../../types/investment.ts'
import {
  InvestmentStatusBadge,
  InvestmentTypeBadge,
  MonthlyRecurringBadge,
} from './components/InvestmentBadges.tsx'
import { InvestmentFormModal } from './components/InvestmentFormModal.tsx'
import { INVESTMENT_TYPE_META } from './components/investmentTypeConfig.ts'
import {
  calculateAbsoluteReturn,
  calculateReturnPercentage,
  formatDate,
  getInvestmentSubtitle,
} from './investmentUtils.ts'

const initialSummary: InvestmentSummary = {
  totalInvested: 0,
  totalCurrentValue: 0,
  totalReturns: 0,
  returnPercentage: 0,
  count: 0,
}

export function InvestmentsPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [investments, setInvestments] = useState<Investment[]>([])
  const [summary, setSummary] = useState<InvestmentSummary>(initialSummary)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const [typeFilter, setTypeFilter] = useState<InvestmentType | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<InvestmentStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [startDateFrom, setStartDateFrom] = useState('')
  const [startDateTo, setStartDateTo] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const hasActiveFilters =
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    startDateFrom !== '' ||
    startDateTo !== ''

  const resetFilters = () => {
    setTypeFilter('ALL')
    setStatusFilter('ALL')
    setSearchQuery('')
    setStartDateFrom('')
    setStartDateTo('')
  }

  const fetchInvestments = useCallback((filters: InvestmentFilters, signal: AbortSignal) => {
    setIsLoading(true)
    setError(null)
    getInvestments(filters, signal)
      .then((response) => {
        if (!signal.aborted) {
          setInvestments(response.items)
          setSummary(response.summary)
        }
      })
      .catch((err: unknown) => {
        if (signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load investments.'))
      })
      .finally(() => {
        if (!signal.aborted) {
          setIsLoading(false)
        }
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchInvestments(
        {
          type: typeFilter,
          status: statusFilter,
          search: searchQuery,
          startDateFrom: startDateFrom || undefined,
          startDateTo: startDateTo || undefined,
        },
        controller.signal,
      )
    }, searchQuery ? 180 : 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [typeFilter, statusFilter, searchQuery, startDateFrom, startDateTo, refreshTick, fetchInvestments])

  const handleCreateInvestment = async (payload: CreateInvestmentPayload) => {
    const created = await createNewInvestment(payload)
    dispatch(addToast({ variant: 'success', message: `Added "${created.name}" to your portfolio.` }))
    setRefreshTick((tick) => tick + 1)
    navigate(`/investments/${created.id}`)
  }

  const positiveOverall = summary.totalReturns >= 0

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Portfolio"
        title="Investments"
        description="Track fixed deposits, equities, mutual funds, PPF, and NPS in one place."
        action={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Plus size={16} />
            Add investment
          </button>
        }
      />

      {/* Quick Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-sm text-slate-400">Total current value</p>
          <p className="mt-3 font-display text-3xl font-semibold">
            {isLoading && investments.length === 0 ? '—' : formatAmount(summary.totalCurrentValue)}
          </p>
          <p
            className={`mt-2 flex items-center gap-1 text-xs ${
              positiveOverall ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {positiveOverall ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {positiveOverall ? '+' : ''}
            {summary.returnPercentage.toFixed(2)}% overall ({summary.count}{' '}
            {summary.count === 1 ? 'holding' : 'holdings'})
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total invested</p>
          <p className="mt-3 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {isLoading && investments.length === 0 ? '—' : formatAmount(summary.totalInvested)}
          </p>
          <p className="mt-2 text-xs text-slate-400">Across filtered portfolio</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Overall returns</p>
          <p
            className={`mt-3 font-display text-2xl font-semibold ${
              positiveOverall
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isLoading && investments.length === 0
              ? '—'
              : `${positiveOverall ? '+' : ''}${formatAmount(summary.totalReturns)}`}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {positiveOverall ? 'Net unrealized & realized gain' : 'Net unrealized loss'}
          </p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Type Pills */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by investment type">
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
            {INVESTMENT_TYPES.map((typeOption) => (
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
                {typeOption}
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.9fr_0.8fr_0.8fr]">
          <label className="relative block">
            <span className="sr-only">Search investments</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by name, symbol, or scheme..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20"
            />
          </label>

          <label className="block">
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as InvestmentStatus | 'ALL')}
              aria-label="Filter by status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All statuses</option>
              {INVESTMENT_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-slate-400 lg:sr-only">
              Start date from
            </span>
            <input
              type="date"
              value={startDateFrom}
              onChange={(event) => setStartDateFrom(event.target.value)}
              aria-label="Start date from"
              title="Start date from"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-slate-400 lg:sr-only">
              Start date to
            </span>
            <input
              type="date"
              value={startDateTo}
              onChange={(event) => setStartDateTo(event.target.value)}
              aria-label="Start date to"
              title="Start date to"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </label>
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

      {/* Content: Loading / Empty / Table + Mobile Cards */}
      {isLoading && investments.length === 0 ? (
        <FinanceLoader variant="section" subtitle="Loading your investment portfolio..." />
      ) : investments.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching investments found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing or adjusting your type, status, search, or date range filters.'
              : 'Get started by adding your first Fixed Deposit, Stock, Mutual Fund, PPF, or NPS.'}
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
              Add investment
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-[2.2fr_0.9fr_1fr_1fr_1.15fr_0.85fr_32px] items-center gap-3 px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Investment</span>
              <span>Type</span>
              <span>Invested</span>
              <span>Current value</span>
              <span>Returns</span>
              <span>Status</span>
              <span className="sr-only">Open</span>
            </div>

            {investments.map((investment) => {
              const absReturn = calculateAbsoluteReturn(
                investment.investedAmount,
                investment.currentValue,
              )
              const pctReturn = calculateReturnPercentage(
                investment.investedAmount,
                investment.currentValue,
              )
              const isPositive = absReturn >= 0
              const meta = INVESTMENT_TYPE_META[investment.type]
              const Icon = meta.icon

              return (
                <button
                  key={investment.id}
                  type="button"
                  onClick={() => navigate(`/investments/${investment.id}`)}
                  className="grid w-full grid-cols-[2.2fr_0.9fr_1fr_1fr_1.15fr_0.85fr_32px] items-center gap-3 border-t border-slate-100 px-6 py-4 text-left text-sm transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`grid size-10 shrink-0 place-items-center rounded-xl ${meta.iconBgClass}`}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold text-slate-900 dark:text-white">
                          {investment.name}
                        </span>
                        {investment.isRecurring && <MonthlyRecurringBadge />}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {getInvestmentSubtitle(investment)} · {formatDate(investment.startDate)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <InvestmentTypeBadge type={investment.type} />
                  </div>

                  <div className="font-medium text-slate-700 dark:text-slate-200">
                    <Amount value={investment.investedAmount} />
                  </div>

                  <div className="font-semibold text-slate-950 dark:text-white">
                    <Amount value={investment.currentValue} />
                  </div>

                  <div>
                    <p
                      className={`font-semibold ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {formatAmount(absReturn)}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        isPositive
                          ? 'text-emerald-600/80 dark:text-emerald-400/80'
                          : 'text-rose-600/80 dark:text-rose-400/80'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {pctReturn.toFixed(2)}%
                    </p>
                  </div>

                  <div>
                    <InvestmentStatusBadge status={investment.status} />
                  </div>

                  <ChevronRight size={16} className="justify-self-end text-slate-400" />
                </button>
              )
            })}
          </div>

          {/* Mobile / Tablet Card View */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:hidden">
            {investments.map((investment) => {
              const absReturn = calculateAbsoluteReturn(
                investment.investedAmount,
                investment.currentValue,
              )
              const pctReturn = calculateReturnPercentage(
                investment.investedAmount,
                investment.currentValue,
              )
              const isPositive = absReturn >= 0

              return (
                <button
                  key={investment.id}
                  type="button"
                  onClick={() => navigate(`/investments/${investment.id}`)}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-300/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <InvestmentTypeBadge type={investment.type} />
                        {investment.isRecurring && <MonthlyRecurringBadge />}
                      </div>
                      <InvestmentStatusBadge status={investment.status} />
                    </div>

                    <h3 className="mt-3 font-display text-base font-semibold text-slate-950 dark:text-white">
                      {investment.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {getInvestmentSubtitle(investment)}
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                    <div>
                      <span className="text-slate-400">Invested</span>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                        <Amount value={investment.investedAmount} />
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Current</span>
                      <p className="mt-1 font-semibold text-slate-950 dark:text-white">
                        <Amount value={investment.currentValue} />
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400">Returns</span>
                      <p
                        className={`mt-1 font-semibold ${
                          isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {pctReturn.toFixed(1)}%
                      </p>
                      <p
                        className={`text-[11px] ${
                          isPositive
                            ? 'text-emerald-600/80 dark:text-emerald-400/80'
                            : 'text-rose-600/80 dark:text-rose-400/80'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {formatAmount(absReturn)}
                      </p>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      <InvestmentFormModal
        isOpen={isAddModalOpen}
        mode="create"
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(payload) => handleCreateInvestment(payload as CreateInvestmentPayload)}
      />
    </div>
  )
}
