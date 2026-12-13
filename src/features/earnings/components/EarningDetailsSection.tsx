import { Calendar, FileText, Repeat, Tag } from 'lucide-react'
import { useCurrency } from '../../../contexts/useCurrency.ts'
import type { Earning } from '../../../types/earning.ts'
import { formatDate, formatFrequencyLabel } from '../earningUtils.ts'
import { getDetailFieldsForEarning, getEarningTypeMeta } from './earningTypeConfig.ts'

export function EarningDetailsSection({ earning }: Readonly<{ earning: Earning }>) {
  const { formatAmount } = useCurrency()
  const meta = getEarningTypeMeta(earning.type)
  const fields = getDetailFieldsForEarning(earning, (amount) => formatAmount(amount))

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
          Earning date {formatDate(earning.date)}
        </span>
      </div>

      {fields.length > 0 ? (
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map((field) => {
            let valueClass = 'text-slate-900 dark:text-white'
            if (field.tone === 'positive') {
              valueClass = 'text-emerald-600 dark:text-emerald-400'
            } else if (field.tone === 'negative') {
              valueClass = 'text-rose-600 dark:text-rose-400'
            }

            return (
              <div
                key={field.key}
                className={`rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40 ${
                  field.spanFull ? 'sm:col-span-2 lg:col-span-3' : ''
                }`}
              >
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {field.label}
                </dt>
                <dd className={`mt-1.5 text-sm font-semibold ${valueClass}`}>{field.value}</dd>
              </div>
            )
          })}

          {earning.isRecurring && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3.5 dark:border-amber-300/20 dark:bg-amber-300/10">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                <Repeat size={12} />
                Recurring schedule
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-amber-950 dark:text-amber-100">
                {formatFrequencyLabel(earning.frequency)}
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Source / Platform
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {earning.source?.trim() || 'Not specified'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Frequency</p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {earning.isRecurring ? formatFrequencyLabel(earning.frequency) : 'One-time'}
            </p>
          </div>
        </div>
      )}

      {/* Tags */}
      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Tag size={13} />
          <span>Tags</span>
        </div>
        {earning.tags.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {earning.tags.map((tag) => (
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
            <p className="mt-1 leading-relaxed">{earning.notes?.trim() || 'No notes added.'}</p>
          </div>
        </div>
        <div className="flex flex-col justify-end gap-1 sm:items-end">
          <span>Created: {formatDate(earning.createdAt)}</span>
          <span>Last updated: {formatDate(earning.updatedAt)}</span>
        </div>
      </div>
    </section>
  )
}
