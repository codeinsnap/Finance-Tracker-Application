import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, Plus, X } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { getErrorMessage } from '../../../services/apiError.ts'
import { createCustomExpenseCategory } from '../../../services/expensesApi.ts'
import {
  EXPENSE_FREQUENCIES,
  EXPENSE_PAYMENT_MODES,
  EXPENSE_STATUSES,
  PREDEFINED_EXPENSE_CATEGORIES,
  type CreateExpensePayload,
  type Expense,
  type ExpenseFrequency,
  type ExpensePaymentMode,
  type ExpenseStatus,
  type UpdateExpensePayload,
} from '../../../types/expense.ts'
import { formatExpenseCategoryLabel } from '../expenseUtils.ts'

const ADD_CUSTOM_SENTINEL = '__ADD_CUSTOM__'

interface ExpenseFormModalProps {
  readonly isOpen: boolean
  readonly mode: 'create' | 'edit'
  readonly initialExpense?: Expense | null
  readonly availableCategories: string[]
  readonly defaultDate?: string
  readonly onClose: () => void
  readonly onSubmit: (payload: CreateExpensePayload | UpdateExpensePayload) => Promise<void>
  readonly onCustomCategoryCreated?: (categories: string[]) => void
}

interface FormState {
  selectedCategoryOption: string
  customCategoryInput: string
  title: string
  amount: string
  date: string
  subcategory: string
  paymentMode: ExpensePaymentMode
  isRecurring: boolean
  frequency: ExpenseFrequency
  merchant: string
  status: ExpenseStatus
  notes: string
  tags: string[]
  tagInput: string
}

function getDefaultFormState(expense?: Expense | null, defaultDate?: string): FormState {
  const today = defaultDate || new Date().toISOString().slice(0, 10)
  return {
    selectedCategoryOption: expense?.category ?? 'FOOD_GROCERIES',
    customCategoryInput: '',
    title: expense?.title ?? '',
    amount: expense ? String(expense.amount) : '',
    date: expense?.date ?? today,
    subcategory: expense?.subcategory ?? '',
    paymentMode: expense?.paymentMode ?? 'UPI',
    isRecurring: expense?.isRecurring ?? false,
    frequency: expense?.frequency ?? 'one-time',
    merchant: expense?.merchant ?? '',
    status: expense?.status ?? 'paid',
    notes: expense?.notes ?? '',
    tags: expense?.tags ? [...expense.tags] : [],
    tagInput: '',
  }
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-amber-300/20'

function Field({
  label,
  children,
  spanFull = false,
}: Readonly<{ label: string; children: React.ReactNode; spanFull?: boolean }>) {
  return (
    <label className={`block ${spanFull ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {children}
    </label>
  )
}

function ExpenseFormModalContent({
  mode,
  initialExpense,
  availableCategories,
  defaultDate,
  onClose,
  onSubmit,
  onCustomCategoryCreated,
}: Omit<ExpenseFormModalProps, 'isOpen'>) {
  const [form, setForm] = useState<FormState>(() =>
    getDefaultFormState(initialExpense, defaultDate),
  )
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const allSelectCategories = Array.from(
    new Set([
      ...PREDEFINED_EXPENSE_CATEGORIES,
      ...availableCategories,
      ...(initialExpense ? [initialExpense.category.toUpperCase()] : []),
    ]),
  )

  const isAddingCustom = form.selectedCategoryOption === ADD_CUSTOM_SENTINEL
  const effectiveCategory = isAddingCustom
    ? form.customCategoryInput.trim()
    : form.selectedCategoryOption

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setError(null)
  }

  const addTag = () => {
    const cleaned = form.tagInput.trim().toLowerCase().replace(/^#/, '')
    if (!cleaned) return
    if (!form.tags.includes(cleaned)) {
      updateField('tags', [...form.tags, cleaned])
    }
    updateField('tagInput', '')
  }

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag()
    }
  }

  const removeTag = (tagToRemove: string) => {
    updateField(
      'tags',
      form.tags.filter((tag) => tag !== tagToRemove),
    )
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (isAddingCustom && !form.customCategoryInput.trim()) {
      setError('Please enter a name for your custom category.')
      return
    }

    const parsedAmount = Number(form.amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than zero.')
      return
    }

    setIsSubmitting(true)
    try {
      let resolvedCategory = effectiveCategory
      if (isAddingCustom) {
        const res = await createCustomExpenseCategory(effectiveCategory)
        resolvedCategory = res.custom.at(-1) ?? effectiveCategory.trim().toUpperCase()
        onCustomCategoryCreated?.(res.all)
      }

      const pendingTag = form.tagInput.trim().toLowerCase().replace(/^#/, '')
      const finalTags =
        pendingTag && !form.tags.includes(pendingTag) ? [...form.tags, pendingTag] : form.tags

      const payload: CreateExpensePayload = {
        title: form.title.trim(),
        amount: parsedAmount,
        date: form.date,
        category: resolvedCategory,
        subcategory: form.subcategory.trim() || undefined,
        paymentMode: form.paymentMode,
        isRecurring: form.isRecurring,
        frequency: form.isRecurring
          ? form.frequency === 'one-time'
            ? 'monthly'
            : form.frequency
          : 'one-time',
        merchant: form.merchant.trim() || undefined,
        notes: form.notes.trim() || undefined,
        tags: finalTags,
        status: form.status,
      }

      await onSubmit(payload)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save expense.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DialogPanel className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            {mode === 'create' ? 'New spending' : 'Update spending'}
          </p>
          <DialogTitle className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
            {mode === 'create' ? 'Add expense' : `Edit ${initialExpense?.title ?? 'expense'}`}
          </DialogTitle>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title / Description" spanFull>
            <input
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Big Basket Groceries or Rent - Landlord"
              className={inputClass}
            />
          </Field>

          <Field label="Amount (INR)">
            <input
              required
              type="number"
              min="0.01"
              step="any"
              value={form.amount}
              onChange={(e) => updateField('amount', e.target.value)}
              placeholder="1500"
              className={inputClass}
            />
          </Field>

          <Field label="Date">
            <input
              required
              type="date"
              value={form.date}
              onChange={(e) => updateField('date', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Category" spanFull={!isAddingCustom}>
            <select
              value={form.selectedCategoryOption}
              onChange={(e) => updateField('selectedCategoryOption', e.target.value)}
              className={inputClass}
            >
              <optgroup label="Predefined categories">
                {PREDEFINED_EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatExpenseCategoryLabel(cat)}
                  </option>
                ))}
              </optgroup>
              {allSelectCategories.some(
                (c) => !(PREDEFINED_EXPENSE_CATEGORIES as readonly string[]).includes(c),
              ) && (
                <optgroup label="Custom categories">
                  {allSelectCategories
                    .filter(
                      (c) => !(PREDEFINED_EXPENSE_CATEGORIES as readonly string[]).includes(c),
                    )
                    .map((customCat) => (
                      <option key={customCat} value={customCat}>
                        {formatExpenseCategoryLabel(customCat)}
                      </option>
                    ))}
                </optgroup>
              )}
              <option value={ADD_CUSTOM_SENTINEL}>+ Add Custom Category…</option>
            </select>
          </Field>

          {isAddingCustom && (
            <Field label="Custom category name">
              <input
                required
                value={form.customCategoryInput}
                onChange={(e) => updateField('customCategoryInput', e.target.value)}
                placeholder="e.g. Pet Care, Home Office"
                className={inputClass}
              />
            </Field>
          )}

          <Field label="Subcategory (optional)">
            <input
              value={form.subcategory}
              onChange={(e) => updateField('subcategory', e.target.value)}
              placeholder="e.g. Supermarket, Streaming"
              className={inputClass}
            />
          </Field>

          <Field label="Merchant / Paid to (optional)">
            <input
              value={form.merchant}
              onChange={(e) => updateField('merchant', e.target.value)}
              placeholder="e.g. BigBasket, BESCOM"
              className={inputClass}
            />
          </Field>

          <Field label="Payment mode">
            <select
              value={form.paymentMode}
              onChange={(e) => updateField('paymentMode', e.target.value as ExpensePaymentMode)}
              className={inputClass}
            >
              {EXPENSE_PAYMENT_MODES.map((modeOpt) => (
                <option key={modeOpt} value={modeOpt}>
                  {modeOpt}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value as ExpenseStatus)}
              className={inputClass}
            >
              {EXPENSE_STATUSES.map((statusOpt) => (
                <option key={statusOpt} value={statusOpt}>
                  {statusOpt.charAt(0).toUpperCase() + statusOpt.slice(1)}
                </option>
              ))}
            </select>
          </Field>

          <div className="flex flex-col justify-center gap-2 sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.isRecurring}
                onChange={(e) => {
                  const checked = e.target.checked
                  setForm((current) => ({
                    ...current,
                    isRecurring: checked,
                    frequency: checked
                      ? current.frequency === 'one-time'
                        ? 'monthly'
                        : current.frequency
                      : 'one-time',
                  }))
                }}
                className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
              />
              Recurring expense (rent, utilities, subscriptions)
            </label>
            {form.isRecurring && (
              <Field label="Frequency">
                <select
                  value={form.frequency === 'one-time' ? 'monthly' : form.frequency}
                  onChange={(e) => updateField('frequency', e.target.value as ExpenseFrequency)}
                  className={inputClass}
                >
                  {EXPENSE_FREQUENCIES.filter((f) => f !== 'one-time').map((freq) => (
                    <option key={freq} value={freq}>
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Tags (optional)
          </span>
          <div className="flex gap-2">
            <input
              value={form.tagInput}
              onChange={(e) => updateField('tagInput', e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add tag and press Enter (e.g. essential, auto-pay)"
              className={inputClass}
            />
            <button
              type="button"
              onClick={addTag}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus size={14} />
              Add
            </button>
          </div>
          {form.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {form.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <Field label="Notes (optional)">
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            placeholder="Receipt remarks, split details, or policy info..."
            className={inputClass}
          />
        </Field>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            {isSubmitting && <LoaderCircle size={15} className="animate-spin" />}
            {mode === 'create' ? 'Add expense' : 'Save changes'}
          </button>
        </div>
      </form>
    </DialogPanel>
  )
}

export function ExpenseFormModal({
  isOpen,
  mode,
  initialExpense,
  availableCategories,
  defaultDate,
  onClose,
  onSubmit,
  onCustomCategoryCreated,
}: ExpenseFormModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
        <div className="flex min-h-full items-center justify-center">
          {isOpen && (
            <ExpenseFormModalContent
              key={`${mode}-${initialExpense?.id ?? 'new'}-${defaultDate ?? ''}`}
              mode={mode}
              initialExpense={initialExpense}
              availableCategories={availableCategories}
              defaultDate={defaultDate}
              onClose={onClose}
              onSubmit={onSubmit}
              onCustomCategoryCreated={onCustomCategoryCreated}
            />
          )}
        </div>
      </div>
    </Dialog>
  )
}
