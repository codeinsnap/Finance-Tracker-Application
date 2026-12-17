import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Clock3,
  FilterX,
  Plus,
  Search,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  createNewEarning,
  getEarnings,
  getEarningTypes,
} from '../../services/earningsApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  EARNING_STATUSES,
  PREDEFINED_EARNING_TYPES,
  type CreateEarningPayload,
  type Earning,
  type EarningFilters,
  type EarningStatus,
  type EarningSummary,
} from '../../types/earning.ts'
import {
  EarningStatusBadge,
  EarningTypeBadge,
  RecurringFrequencyBadge,
} from './components/EarningBadges.tsx'
import { EarningFormModal } from './components/EarningFormModal.tsx'
import { getEarningTypeMeta } from './components/earningTypeConfig.ts'
import {
  formatDate,
  formatEarningTypeLabel,
  getEarningSubtitle,
} from './earningUtils.ts'

const initialSummary: EarningSummary = {
  totalEarnings: 0,
  thisMonthEarnings: 0,
  pendingAmount: 0,
  receivedCount: 0,
  pendingCount: 0,
  count: 0,
  breakdownByType: [],
}

export function EarningsPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [earnings, setEarnings] = useState<Earning[]>([])
  const [summary, setSummary] = useState<EarningSummary>(initialSummary)
  const [availableTypes, setAvailableTypes] = useState<string[]>([...PREDEFINED_EARNING_TYPES])
  const [availableTags, setAvailableTags] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<EarningStatus | 'ALL'>('ALL')
  const [recurringFilter, setRecurringFilter] = useState<'ALL' | 'recurring' | 'one-time'>('ALL')
  const [tagFilter, setTagFilter] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const hasActiveFilters =
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    recurringFilter !== 'ALL' ||
    tagFilter !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    dateFrom !== '' ||
    dateTo !== ''

  const resetFilters = () => {
    setTypeFilter('ALL')
    setStatusFilter('ALL')
    setRecurringFilter('ALL')
    setTagFilter('ALL')
    setSearchQuery('')
    setDateFrom('')
    setDateTo('')
  }

  const fetchEarnings = useCallback((filters: EarningFilters, signal: AbortSignal) => {
    setIsLoading(true)
    setError(null)
    Promise.all([getEarnings(filters, signal), getEarningTypes(signal)])
      .then(([listRes, typesRes]) => {
        if (!signal.aborted) {
          setEarnings(listRes.items)
          setSummary(listRes.summary)
          setAvailableTypes(typesRes.all)
          setAvailableTags(listRes.availableTags)
        }
      })
      .catch((err: unknown) => {
        if (signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load earnings.'))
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
        fetchEarnings(
          {
            type: typeFilter,
            status: statusFilter,
            recurring: recurringFilter,
            tag: tagFilter,
            search: searchQuery,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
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
    recurringFilter,
    tagFilter,
    searchQuery,
    dateFrom,
    dateTo,
    refreshTick,
    fetchEarnings,
  ])

  const handleCreateEarning = async (payload: CreateEarningPayload) => {
    const created = await createNewEarning(payload)
    dispatch(addToast({ variant: 'success', message: `Recorded "${created.title}".` }))
    setRefreshTick((tick) => tick + 1)
    navigate(`/earnings/${created.id}`)
  }

  const positiveTotal = summary.totalEarnings >= 0

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Income"
        title="Earnings"
        description="Track salary, intraday trades, freelance invoices, creator revenue, and custom income streams."
        action={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Plus size={16} />
            Add earning
          </button>
        }
      />

      {/* Top Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-sm text-slate-400">Total earnings</p>
          <p className="mt-3 font-display text-3xl font-semibold">
            {isLoading && earnings.length === 0 ? '—' : formatAmount(summary.totalEarnings)}
          </p>
          <p
            className={`mt-2 flex items-center gap-1 text-xs ${
              positiveTotal ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {positiveTotal ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            Across {summary.count} {summary.count === 1 ? 'entry' : 'entries'} (excl. cancelled)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">This month</p>
          <p className="mt-3 font-display text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
            {isLoading && earnings.length === 0 ? '—' : formatAmount(summary.thisMonthEarnings)}
          </p>
          <p className="mt-2 text-xs text-slate-400">Current calendar month</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Pending amount</p>
          <p className="mt-3 font-display text-2xl font-semibold text-amber-600 dark:text-amber-300">
            {isLoading && earnings.length === 0 ? '—' : formatAmount(summary.pendingAmount)}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
            <Clock3 size={12} />
            {summary.pendingCount} {summary.pendingCount === 1 ? 'payout' : 'payouts'} awaiting
          </p>
        </div>

        {/* Breakdown by Type */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Breakdown by type</p>
          {summary.breakdownByType.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No active earnings in selection</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {summary.breakdownByType.slice(0, 3).map((item) => {
                const meta = getEarningTypeMeta(item.type)
                return (
                  <div key={item.type}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                        {meta.label}
                      </span>
                      <span className="shrink-0 font-semibold text-slate-900 dark:text-white">
                        {Math.round(item.percentage)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${meta.barClass}`}
                        style={{ width: `${Math.min(100, Math.max(4, item.percentage))}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Dynamic Type Filter Pills (Predefined + Custom) */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by earning type">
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
            {availableTypes.map((typeOption) => {
              const isCustom = !(PREDEFINED_EARNING_TYPES as readonly string[]).includes(typeOption)
              return (
                <button
                  key={typeOption}
                  type="button"
                  onClick={() => setTypeFilter(typeOption)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    typeFilter === typeOption
                      ? 'bg-slate-900 text-white dark:bg-amber-300 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {formatEarningTypeLabel(typeOption)}
                  {isCustom && (
                    <span className="rounded bg-black/10 px-1 text-[10px] dark:bg-white/15">
                      Custom
                    </span>
                  )}
                </button>
              )
            })}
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.85fr_0.85fr_0.8fr_0.8fr]">
          <label className="relative block">
            <span className="sr-only">Search earnings</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search title, source, client, symbol..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20"
            />
          </label>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as EarningStatus | 'ALL')}
            aria-label="Filter by status"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All statuses</option>
            {EARNING_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={recurringFilter}
            onChange={(event) =>
              setRecurringFilter(event.target.value as 'ALL' | 'recurring' | 'one-time')
            }
            aria-label="Filter by recurrence"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All schedules</option>
            <option value="recurring">Recurring only</option>
            <option value="one-time">One-time only</option>
          </select>

          <select
            value={tagFilter}
            onChange={(event) => setTagFilter(event.target.value)}
            aria-label="Filter by tag"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All tags</option>
            {availableTags.map((tagOption) => (
              <option key={tagOption} value={tagOption}>
                #{tagOption}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            aria-label="Date from"
            title="Date from"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            aria-label="Date to"
            title="Date to"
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

      {/* Listing Content */}
      {isLoading && earnings.length === 0 ? (
        <FinanceLoader variant="section" subtitle="Loading your earnings & income streams..." />
      ) : earnings.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching earnings found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing or adjusting your type, status, tag, schedule, or date range filters.'
              : 'Record your salary, trades, freelance work, or create a custom income stream.'}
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
              Add earning
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-[2.2fr_1.15fr_1.1fr_0.9fr_1fr_0.85fr_32px] items-center gap-3 px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Earning</span>
              <span>Type</span>
              <span>Source</span>
              <span>Date</span>
              <span>Amount</span>
              <span>Status</span>
              <span className="sr-only">Open</span>
            </div>

            {earnings.map((earning) => {
              const meta = getEarningTypeMeta(earning.type)
              const Icon = meta.icon
              const isPositive = earning.amount >= 0

              return (
                <button
                  key={earning.id}
                  type="button"
                  onClick={() => navigate(`/earnings/${earning.id}`)}
                  className="grid w-full grid-cols-[2.2fr_1.15fr_1.1fr_0.9fr_1fr_0.85fr_32px] items-center gap-3 border-t border-slate-100 px-6 py-4 text-left text-sm transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/40"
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
                          {earning.title}
                        </span>
                        {earning.isRecurring && (
                          <RecurringFrequencyBadge frequency={earning.frequency} />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {getEarningSubtitle(earning)}
                        {earning.tags.length > 0 && ` · #${earning.tags.slice(0, 2).join(' #')}`}
                      </p>
                    </div>
                  </div>

                  <div>
                    <EarningTypeBadge type={earning.type} />
                  </div>

                  <div className="truncate text-slate-600 dark:text-slate-300">
                    {earning.source?.trim() || '—'}
                  </div>

                  <div className="text-slate-500 dark:text-slate-400">
                    {formatDate(earning.date)}
                  </div>

                  <div
                    className={`font-semibold ${
                      earning.status === 'cancelled'
                        ? 'text-slate-400 line-through'
                        : isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isPositive ? '+' : ''}
                    {formatAmount(earning.amount)}
                  </div>

                  <div>
                    <EarningStatusBadge status={earning.status} />
                  </div>

                  <ChevronRight size={16} className="justify-self-end text-slate-400" />
                </button>
              )
            })}
          </div>

          {/* Mobile / Tablet Card View */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:hidden">
            {earnings.map((earning) => {
              const isPositive = earning.amount >= 0
              return (
                <button
                  key={earning.id}
                  type="button"
                  onClick={() => navigate(`/earnings/${earning.id}`)}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-300/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EarningTypeBadge type={earning.type} />
                        {earning.isRecurring && (
                          <RecurringFrequencyBadge frequency={earning.frequency} />
                        )}
                      </div>
                      <EarningStatusBadge status={earning.status} />
                    </div>

                    <h3 className="mt-3 font-display text-base font-semibold text-slate-950 dark:text-white">
                      {earning.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {earning.source?.trim() || getEarningSubtitle(earning)}
                    </p>
                  </div>

                  <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                    <div>
                      <span className="text-slate-400">Date</span>
                      <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
                        {formatDate(earning.date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400">Amount</span>
                      <p
                        className={`mt-1 text-sm font-semibold ${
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
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      <EarningFormModal
        isOpen={isAddModalOpen}
        mode="create"
        availableTypes={availableTypes}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(payload) => handleCreateEarning(payload as CreateEarningPayload)}
        onCustomTypeCreated={(types) => setAvailableTypes(types)}
      />
    </div>
  )
}
