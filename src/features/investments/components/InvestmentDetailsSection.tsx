import { Calendar, FileText, Repeat } from 'lucide-react'
import { useCurrency } from '../../../contexts/useCurrency.ts'
import type { Investment, NPSInvestment } from '../../../types/investment.ts'
import { formatDate } from '../investmentUtils.ts'
import { getDetailFieldsForInvestment, INVESTMENT_TYPE_META } from './investmentTypeConfig.ts'

function NPSAllocationBar({ allocation }: Readonly<{ allocation: NPSInvestment['details']['allocation'] }>) {
  return (
    <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
      <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
        <span>Asset Allocation Breakdown</span>
        <span className="text-slate-400">
          {allocation.equity + allocation.corporate + allocation.government}% Total
        </span>
      </div>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className="bg-amber-400 dark:bg-amber-300"
          style={{ width: `${allocation.equity}%` }}
          title={`Equity: ${allocation.equity}%`}
        />
        <div
          className="bg-sky-500 dark:bg-sky-400"
          style={{ width: `${allocation.corporate}%` }}
          title={`Corporate Bonds: ${allocation.corporate}%`}
        />
        <div
          className="bg-emerald-500 dark:bg-emerald-400"
          style={{ width: `${allocation.government}%` }}
          title={`Government Securities: ${allocation.government}%`}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-amber-400 dark:bg-amber-300" />
          Equity ({allocation.equity}%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-sky-500 dark:bg-sky-400" />
          Corporate Bonds ({allocation.corporate}%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          Government Securities ({allocation.government}%)
        </span>
      </div>
    </div>
  )
}

export function InvestmentDetailsSection({ investment }: Readonly<{ investment: Investment }>) {
  const { formatAmount } = useCurrency()
  const meta = INVESTMENT_TYPE_META[investment.type]
  const fields = getDetailFieldsForInvestment(investment)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            {meta.label} details
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{meta.description}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Calendar size={13} />
          Started {formatDate(investment.startDate)}
        </span>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <div
            key={field.key}
            className={`rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40 ${
              field.spanFull ? 'sm:col-span-2 lg:col-span-3' : ''
            }`}
          >
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{field.label}</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {field.getValue(investment, (amount) => formatAmount(amount))}
            </dd>
          </div>
        ))}

        {investment.isRecurring && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3.5 dark:border-amber-300/20 dark:bg-amber-300/10">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-200">
              <Repeat size={12} />
              Monthly recurring plan
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-amber-950 dark:text-amber-100">
              {investment.recurringAmount ? `${formatAmount(investment.recurringAmount)} / month` : 'Active monthly'}
            </dd>
          </div>
        )}
      </dl>

      {investment.type === 'NPS' && <NPSAllocationBar allocation={investment.details.allocation} />}

      <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-start gap-2">
          <FileText size={14} className="mt-0.5 shrink-0 text-slate-400" />
          <div>
            <p className="font-medium text-slate-700 dark:text-slate-300">Notes</p>
            <p className="mt-1 leading-relaxed">{investment.notes?.trim() || 'No notes added.'}</p>
          </div>
        </div>
        <div className="flex flex-col justify-end gap-1 sm:items-end">
          <span>Created: {formatDate(investment.createdAt)}</span>
          <span>Last updated: {formatDate(investment.updatedAt)}</span>
        </div>
      </div>
    </section>
  )
}
