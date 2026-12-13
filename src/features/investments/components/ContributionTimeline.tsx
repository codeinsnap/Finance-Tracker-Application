import { CalendarClock, Plus } from 'lucide-react'
import { useCurrency } from '../../../contexts/useCurrency.ts'
import type { InvestmentContribution } from '../../../types/investment.ts'
import { formatDate } from '../investmentUtils.ts'

interface ContributionTimelineProps {
  readonly contributions: InvestmentContribution[]
  readonly isRecurring?: boolean
  readonly canAddContribution: boolean
  readonly onAddContribution: () => void
}

export function ContributionTimeline({
  contributions,
  isRecurring,
  canAddContribution,
  onAddContribution,
}: ContributionTimelineProps) {
  const { formatAmount } = useCurrency()
  const sorted = [...contributions].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-300/10 dark:text-amber-300">
            <CalendarClock size={18} />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Contribution history
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isRecurring
                ? 'Recorded monthly installments and top-up contributions.'
                : 'Recorded deposits and purchase installments.'}
            </p>
          </div>
        </div>
        {canAddContribution && (
          <button
            type="button"
            onClick={onAddContribution}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus size={14} />
            Add contribution
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No individual contributions logged yet.
        </div>
      ) : (
        <ol className="relative ml-2 space-y-4 border-l border-slate-200 pl-6 dark:border-slate-800">
          {sorted.map((entry, index) => (
            <li key={entry.id} className="relative">
              <span
                className={`absolute -left-[29px] top-1.5 size-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                  index === 0 ? 'bg-amber-400 dark:bg-amber-300' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {formatAmount(entry.amount)}
                  </p>
                  {entry.note && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{entry.note}</p>
                  )}
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {formatDate(entry.date)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
