import {
  AlertCircle,
  Calendar,
  ChevronDown,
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
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  createNewExpense,
  getExpenseCategories,
  getExpenses,
} from '../../services/expensesApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  EXPENSE_PAYMENT_MODES,
  PREDEFINED_EXPENSE_CATEGORIES,
  type CreateExpensePayload,
  type ExpenseFilters,
  type ExpenseMonthGroup,
  type ExpensePaymentMode,
  type ExpenseSummary,
} from '../../types/expense.ts'
import {
  ExpenseCategoryBadge,
  ExpenseStatusBadge,
  RecurringExpenseBadge,
} from './components/ExpenseBadges.tsx'
import { getExpenseCategoryMeta } from './components/expenseCategoryConfig.ts'
import { ExpenseFormModal } from './components/ExpenseFormModal.tsx'
import { formatExpenseCategoryLabel, formatShortDay } from './expenseUtils.ts'

const initialSummary: ExpenseSummary = {
  thisMonthTotal: 0,
  lastMonthTotal: 0,
  averageMonthlyExpense: 0,
  highestCategory: null,
  totalFilteredAmount: 0,
  totalCount: 0,
  monthCount: 0,
}

export function ExpensesPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [months, setMonths] = useState<ExpenseMonthGroup[]>([])
  const [summary, setSummary] = useState<ExpenseSummary>(initialSummary)
  const [availableCategories, setAvailableCategories] = useState<string[]>([
    ...PREDEFINED_EXPENSE_CATEGORIES,
  ])
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [paymentModeFilter, setPaymentModeFilter] = useState<ExpensePaymentMode | 'ALL'>('ALL')
  const [recurringFilter, setRecurringFilter] = useState<'ALL' | 'recurring' | 'one-time'>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const hasActiveFilters =
    categoryFilter !== 'ALL' ||
    paymentModeFilter !== 'ALL' ||
    recurringFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    searchQuery.trim().length > 0

  const resetFilters = () => {
    setCategoryFilter('ALL')
    setPaymentModeFilter('ALL')
    setRecurringFilter('ALL')
    setDateFrom('')
    setDateTo('')
    setSearchQuery('')
  }

  const fetchExpenses = useCallback((filters: ExpenseFilters, signal: AbortSignal) => {
    setIsLoading(true)
    setError(null)
    Promise.all([getExpenses(filters, signal), getExpenseCategories(signal)])
      .then(([listRes, catRes]) => {
        if (!signal.aborted) {
          setMonths(listRes.months)
          setSummary(listRes.summary)
          setAvailableCategories(catRes.all)
        }
      })
      .catch((err: unknown) => {
        if (signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load expenses.'))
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
        fetchExpenses(
          {
            category: categoryFilter,
            paymentMode: paymentModeFilter,
            recurring: recurringFilter,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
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
    categoryFilter,
    paymentModeFilter,
    recurringFilter,
    dateFrom,
    dateTo,
    searchQuery,
    refreshTick,
    fetchExpenses,
  ])

  const handleCreateExpense = async (payload: CreateExpensePayload) => {
    const created = await createNewExpense(payload)
    dispatch(addToast({ variant: 'success', message: `Logged expense "${created.title}".` }))
    setRefreshTick((tick) => tick + 1)
  }

  const toggleMonth = (monthKey: string) => {
    setCollapsedMonths((current) => ({
      ...current,
      [monthKey]: !current[monthKey],
    }))
  }

  const allCollapsed =
    months.length > 0 && months.every((group) => Boolean(collapsedMonths[group.monthKey]))

  const toggleAllMonths = () => {
    if (allCollapsed) {
      setCollapsedMonths({})
    } else {
      const next: Record<string, boolean> = {}
      for (const group of months) {
        next[group.monthKey] = true
      }
      setCollapsedMonths(next)
    }
  }

  const momDiff =
    summary.lastMonthTotal > 0
      ? ((summary.thisMonthTotal - summary.lastMonthTotal) / summary.lastMonthTotal) * 100
      : null

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Spending"
        title="Expenses"
        description="Track your monthly spending grouped chronologically by month and category."
        action={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Plus size={16} />
            Add expense
          </button>
        }
      />

      {/* Top Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-sm text-slate-400">This month total</p>
          <p className="mt-3 font-display text-3xl font-semibold">
            {isLoading && months.length === 0 ? '—' : formatAmount(summary.thisMonthTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {momDiff === null
              ? 'Current calendar month'
              : `${momDiff >= 0 ? '+' : ''}${momDiff.toFixed(1)}% vs last month`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Last month total</p>
          <p className="mt-3 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {isLoading && months.length === 0 ? '—' : formatAmount(summary.lastMonthTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-400">Previous calendar month</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">Average monthly expense</p>
          <p className="mt-3 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {isLoading && months.length === 0 ? '—' : formatAmount(summary.averageMonthlyExpense)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Across {summary.monthCount} {summary.monthCount === 1 ? 'month' : 'months'} (
            {summary.totalCount} items)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Highest category (this month)
          </p>
          {summary.highestCategory ? (
            <>
              <p className="mt-3 truncate font-display text-2xl font-semibold text-slate-950 dark:text-white">
                {formatExpenseCategoryLabel(summary.highestCategory.category)}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {formatAmount(summary.highestCategory.amount)} (
                {summary.highestCategory.percentage.toFixed(0)}% of this month)
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-2xl font-semibold text-slate-400">—</p>
              <p className="mt-2 text-xs text-slate-400">No spending this month</p>
            </>
          )}
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {months.length > 1 && (
              <button
                type="button"
                onClick={toggleAllMonths}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Calendar size={13} />
                {allCollapsed ? 'Expand all months' : 'Collapse all months'}
              </button>
            )}
            <span className="text-xs text-slate-400">
              Showing {summary.totalCount} {summary.totalCount === 1 ? 'expense' : 'expenses'} (
              {formatAmount(summary.totalFilteredAmount)} total)
            </span>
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_0.9fr_0.85fr_0.8fr_0.8fr]">
          <label className="relative block">
            <span className="sr-only">Search expenses</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search title or merchant..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20"
            />
          </label>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {formatExpenseCategoryLabel(cat)}
              </option>
            ))}
          </select>

          <select
            value={paymentModeFilter}
            onChange={(event) =>
              setPaymentModeFilter(event.target.value as ExpensePaymentMode | 'ALL')
            }
            aria-label="Filter by payment mode"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All payment modes</option>
            {EXPENSE_PAYMENT_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>

          <select
            value={recurringFilter}
            onChange={(event) =>
              setRecurringFilter(event.target.value as 'ALL' | 'recurring' | 'one-time')
            }
            aria-label="Filter by schedule"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All schedules</option>
            <option value="recurring">Recurring only</option>
            <option value="one-time">One-time only</option>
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

      {/* Month-wise Grouped Expenses */}
      {isLoading && months.length === 0 ? (
        <FinanceLoader variant="section" subtitle="Organizing your monthly expenses..." />
      ) : months.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching expenses found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing or adjusting your category, payment mode, schedule, or date range filters.'
              : 'Record your first expense to see your monthly spending breakdown.'}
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
              Add expense
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {months.map((group) => {
            const isCollapsed = Boolean(collapsedMonths[group.monthKey])

            return (
              <section
                key={group.monthKey}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Month Header Row */}
                <button
                  type="button"
                  onClick={() => toggleMonth(group.monthKey)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center justify-between gap-4 bg-slate-50/80 px-6 py-4 text-left transition hover:bg-slate-100/80 dark:bg-slate-800/50 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-7 place-items-center rounded-lg bg-white text-slate-500 shadow-2xs dark:bg-slate-900 dark:text-slate-400">
                      {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                          {group.label}
                        </h2>
                        <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {group.count} {group.count === 1 ? 'expense' : 'expenses'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Month total
                    </p>
                    <p className="font-display text-xl font-semibold text-slate-950 dark:text-white">
                      {formatAmount(group.totalAmount)}
                    </p>
                  </div>
                </button>

                {/* Individual Expenses Sub-list */}
                {!isCollapsed && (
                  <div className="divide-y divide-slate-100 border-t border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                    {group.items.map((expense) => {
                      const meta = getExpenseCategoryMeta(expense.category)
                      const Icon = meta.icon

                      return (
                        <button
                          key={expense.id}
                          type="button"
                          onClick={() => navigate(`/expenses/${expense.id}`)}
                          className="flex w-full flex-col justify-between gap-3 px-6 py-4 text-left transition hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-800/30"
                        >
                          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                            <div
                              className={`grid size-9 shrink-0 place-items-center rounded-xl ${meta.iconBgClass}`}
                            >
                              <Icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-semibold text-slate-900 dark:text-white">
                                  {expense.title}
                                </span>
                                <ExpenseCategoryBadge category={expense.category} />
                                {expense.isRecurring && (
                                  <RecurringExpenseBadge frequency={expense.frequency} />
                                )}
                                {expense.status === 'pending' && (
                                  <ExpenseStatusBadge status={expense.status} />
                                )}
                              </div>
                              <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                                {formatShortDay(expense.date)}
                                {expense.merchant ? ` · ${expense.merchant}` : ''}
                                {` · ${expense.paymentMode}`}
                                {expense.subcategory ? ` · ${expense.subcategory}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 pl-12.5 sm:justify-end sm:pl-0">
                            <span className="font-display text-base font-semibold text-slate-950 dark:text-white">
                              {formatAmount(expense.amount)}
                            </span>
                            <ChevronRight size={16} className="text-slate-400" />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      <ExpenseFormModal
        isOpen={isAddModalOpen}
        mode="create"
        availableCategories={availableCategories}
        defaultDate={new Date().toISOString().slice(0, 10)}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(payload) => handleCreateExpense(payload as CreateExpensePayload)}
        onCustomCategoryCreated={(categories) => setAvailableCategories(categories)}
      />
    </div>
  )
}
