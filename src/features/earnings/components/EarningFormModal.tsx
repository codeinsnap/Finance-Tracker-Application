import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, Plus, X } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { getErrorMessage } from '../../../services/apiError.ts'
import {
  EARNING_FREQUENCIES,
  EARNING_STATUSES,
  PREDEFINED_EARNING_TYPES,
  type CreateEarningPayload,
  type CreatorDetails,
  type Earning,
  type EarningDetails,
  type EarningFrequency,
  type EarningStatus,
  type FreelancingDetails,
  type IntradayTradingDetails,
  type SalaryDetails,
  type SalaryPayCycle,
  type UpdateEarningPayload,
} from '../../../types/earning.ts'
import { createCustomEarningType } from '../../../services/earningsApi.ts'
import { formatEarningTypeLabel } from '../earningUtils.ts'

const ADD_CUSTOM_SENTINEL = '__ADD_CUSTOM__'

interface EarningFormModalProps {
  readonly isOpen: boolean
  readonly mode: 'create' | 'edit'
  readonly initialEarning?: Earning | null
  readonly availableTypes: string[]
  readonly onClose: () => void
  readonly onSubmit: (payload: CreateEarningPayload | UpdateEarningPayload) => Promise<void>
  readonly onCustomTypeCreated?: (types: string[]) => void
}

interface FormState {
  selectedTypeOption: string
  customTypeInput: string
  title: string
  amount: string
  date: string
  isRecurring: boolean
  frequency: EarningFrequency
  source: string
  status: EarningStatus
  notes: string
  tags: string[]
  tagInput: string
  // SALARY
  employer: string
  payCycle: SalaryPayCycle
  grossAmount: string
  netAmount: string
  deductionTax: string
  deductionPf: string
  deductionOther: string
  // INTRADAY_TRADING
  symbol: string
  quantity: string
  buyPrice: string
  sellPrice: string
  profitLoss: string
  brokerage: string
  tradeDate: string
  // FREELANCING
  clientName: string
  projectName: string
  invoiceNumber: string
  paymentMethod: string
  // YOUTUBE / INSTAGRAM
  platformHandle: string
  contentType: string
  views: string
  engagement: string
  brand: string
}

function getDefaultFormState(earning?: Earning | null): FormState {
  const today = new Date().toISOString().slice(0, 10)
  const base: FormState = {
    selectedTypeOption: earning?.type ?? 'SALARY',
    customTypeInput: '',
    title: earning?.title ?? '',
    amount: earning ? String(earning.amount) : '',
    date: earning?.date ?? today,
    isRecurring: earning?.isRecurring ?? false,
    frequency: earning?.frequency ?? 'one-time',
    source: earning?.source ?? '',
    status: earning?.status ?? 'received',
    notes: earning?.notes ?? '',
    tags: earning?.tags ? [...earning.tags] : [],
    tagInput: '',
    employer: '',
    payCycle: 'monthly',
    grossAmount: '',
    netAmount: '',
    deductionTax: '',
    deductionPf: '',
    deductionOther: '',
    symbol: '',
    quantity: '',
    buyPrice: '',
    sellPrice: '',
    profitLoss: '',
    brokerage: '0',
    tradeDate: today,
    clientName: '',
    projectName: '',
    invoiceNumber: '',
    paymentMethod: 'Bank Transfer',
    platformHandle: '',
    contentType: 'long-form',
    views: '',
    engagement: '',
    brand: '',
  }

  if (!earning || !earning.details) return base

  const type = earning.type.trim().toUpperCase()
  if (type === 'SALARY') {
    const d = earning.details as SalaryDetails
    return {
      ...base,
      employer: d.employer ?? '',
      payCycle: d.payCycle ?? 'monthly',
      grossAmount: d.grossAmount !== undefined ? String(d.grossAmount) : '',
      netAmount: d.netAmount !== undefined ? String(d.netAmount) : '',
      deductionTax: d.deductions?.tax !== undefined ? String(d.deductions.tax) : '',
      deductionPf: d.deductions?.pf !== undefined ? String(d.deductions.pf) : '',
      deductionOther: d.deductions?.other !== undefined ? String(d.deductions.other) : '',
    }
  }
  if (type === 'INTRADAY_TRADING') {
    const d = earning.details as IntradayTradingDetails
    return {
      ...base,
      symbol: d.symbol ?? '',
      quantity: d.quantity !== undefined ? String(d.quantity) : '',
      buyPrice: d.buyPrice !== undefined ? String(d.buyPrice) : '',
      sellPrice: d.sellPrice !== undefined ? String(d.sellPrice) : '',
      profitLoss: d.profitLoss !== undefined ? String(d.profitLoss) : '',
      brokerage: d.brokerage !== undefined ? String(d.brokerage) : '0',
      tradeDate: d.tradeDate ?? earning.date,
    }
  }
  if (type === 'FREELANCING') {
    const d = earning.details as FreelancingDetails
    return {
      ...base,
      clientName: d.clientName ?? '',
      projectName: d.projectName ?? '',
      invoiceNumber: d.invoiceNumber ?? '',
      paymentMethod: d.paymentMethod ?? 'Bank Transfer',
    }
  }
  if (type === 'YOUTUBE' || type === 'INSTAGRAM') {
    const d = earning.details as CreatorDetails
    return {
      ...base,
      platformHandle: d.platformHandle ?? '',
      contentType: d.contentType ?? (type === 'INSTAGRAM' ? 'reels' : 'long-form'),
      views: d.views !== undefined ? String(d.views) : '',
      engagement: d.engagement ?? '',
      brand: d.brand ?? '',
    }
  }

  return base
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

interface TypeFieldsProps {
  form: FormState
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void
  onIntradayChange?: (next: Partial<FormState>) => void
}

function SalaryFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Employer / Company">
        <input
          required
          value={form.employer}
          onChange={(e) => updateField('employer', e.target.value)}
          placeholder="Horizon FinTech Pvt Ltd"
          className={inputClass}
        />
      </Field>
      <Field label="Pay cycle">
        <select
          value={form.payCycle}
          onChange={(e) => updateField('payCycle', e.target.value as SalaryPayCycle)}
          className={inputClass}
        >
          <option value="monthly">Monthly</option>
          <option value="bi-weekly">Bi-weekly</option>
        </select>
      </Field>
      <Field label="Gross amount (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.grossAmount}
          onChange={(e) => updateField('grossAmount', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Net amount (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.netAmount}
          onChange={(e) => updateField('netAmount', e.target.value)}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Field label="Tax deduction (opt)">
          <input
            type="number"
            min="0"
            step="any"
            value={form.deductionTax}
            onChange={(e) => updateField('deductionTax', e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </Field>
        <Field label="PF deduction (opt)">
          <input
            type="number"
            min="0"
            step="any"
            value={form.deductionPf}
            onChange={(e) => updateField('deductionPf', e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </Field>
        <Field label="Other (opt)">
          <input
            type="number"
            min="0"
            step="any"
            value={form.deductionOther}
            onChange={(e) => updateField('deductionOther', e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </Field>
      </div>
    </>
  )
}

function IntradayFields({ form, updateField, onIntradayChange }: Readonly<TypeFieldsProps>) {
  const handleNumericChange = (key: keyof FormState, value: string) => {
    const merged = { ...form, [key]: value }
    const qty = Number(merged.quantity)
    const buy = Number(merged.buyPrice)
    const sell = Number(merged.sellPrice)
    const brok = Number(merged.brokerage || 0)

    if (
      merged.quantity !== '' &&
      merged.buyPrice !== '' &&
      merged.sellPrice !== '' &&
      Number.isFinite(qty) &&
      Number.isFinite(buy) &&
      Number.isFinite(sell)
    ) {
      const calculated = Number(((sell - buy) * qty - (Number.isFinite(brok) ? brok : 0)).toFixed(2))
      onIntradayChange?.({
        [key]: value,
        profitLoss: String(calculated),
        amount: String(calculated),
      })
      return
    }
    updateField(key, value)
  }

  return (
    <>
      <Field label="Symbol / Scrip">
        <input
          required
          value={form.symbol}
          onChange={(e) => updateField('symbol', e.target.value.toUpperCase())}
          placeholder="RELIANCE"
          className={inputClass}
        />
      </Field>
      <Field label="Quantity">
        <input
          required
          type="number"
          min="1"
          step="any"
          value={form.quantity}
          onChange={(e) => handleNumericChange('quantity', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Buy price (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.buyPrice}
          onChange={(e) => handleNumericChange('buyPrice', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Sell price (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.sellPrice}
          onChange={(e) => handleNumericChange('sellPrice', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Brokerage / charges (INR)">
        <input
          type="number"
          min="0"
          step="any"
          value={form.brokerage}
          onChange={(e) => handleNumericChange('brokerage', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Net Profit / Loss (INR)">
        <input
          required
          type="number"
          step="any"
          value={form.profitLoss}
          onChange={(e) => updateField('profitLoss', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Trade date" spanFull>
        <input
          required
          type="date"
          value={form.tradeDate}
          onChange={(e) => updateField('tradeDate', e.target.value)}
          className={inputClass}
        />
      </Field>
    </>
  )
}

function FreelancingFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Client name">
        <input
          required
          value={form.clientName}
          onChange={(e) => updateField('clientName', e.target.value)}
          placeholder="Kinetix Labs"
          className={inputClass}
        />
      </Field>
      <Field label="Project name">
        <input
          required
          value={form.projectName}
          onChange={(e) => updateField('projectName', e.target.value)}
          placeholder="Treasury Analytics Revamp"
          className={inputClass}
        />
      </Field>
      <Field label="Invoice number (optional)">
        <input
          value={form.invoiceNumber}
          onChange={(e) => updateField('invoiceNumber', e.target.value)}
          placeholder="INV-2026-118"
          className={inputClass}
        />
      </Field>
      <Field label="Payment method">
        <input
          required
          value={form.paymentMethod}
          onChange={(e) => updateField('paymentMethod', e.target.value)}
          placeholder="Bank Transfer / Wise / UPI"
          className={inputClass}
        />
      </Field>
    </>
  )
}

function CreatorFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Channel / Platform handle">
        <input
          required
          value={form.platformHandle}
          onChange={(e) => updateField('platformHandle', e.target.value)}
          placeholder="@BuildWithArjun"
          className={inputClass}
        />
      </Field>
      <Field label="Content type">
        <input
          required
          value={form.contentType}
          onChange={(e) => updateField('contentType', e.target.value)}
          placeholder="long-form, shorts, reels, sponsored"
          className={inputClass}
        />
      </Field>
      <Field label="Views (optional)">
        <input
          type="number"
          min="0"
          value={form.views}
          onChange={(e) => updateField('views', e.target.value)}
          placeholder="150000"
          className={inputClass}
        />
      </Field>
      <Field label="Engagement (optional)">
        <input
          value={form.engagement}
          onChange={(e) => updateField('engagement', e.target.value)}
          placeholder="6.2% CTR or 7.8% ER"
          className={inputClass}
        />
      </Field>
      <Field label="Brand / Campaign (if sponsored)" spanFull>
        <input
          value={form.brand}
          onChange={(e) => updateField('brand', e.target.value)}
          placeholder="Optional sponsor name"
          className={inputClass}
        />
      </Field>
    </>
  )
}

const PREDEFINED_FIELD_COMPONENTS: Record<string, React.ComponentType<TypeFieldsProps>> = {
  SALARY: SalaryFields,
  INTRADAY_TRADING: IntradayFields,
  FREELANCING: FreelancingFields,
  YOUTUBE: CreatorFields,
  INSTAGRAM: CreatorFields,
}

function buildDetails(effectiveType: string, form: FormState): EarningDetails | undefined {
  const normalized = effectiveType.trim().toUpperCase()

  if (normalized === 'SALARY') {
    const hasDeductions =
      form.deductionTax !== '' || form.deductionPf !== '' || form.deductionOther !== ''
    return {
      employer: form.employer.trim(),
      payCycle: form.payCycle,
      grossAmount: Number(form.grossAmount),
      netAmount: Number(form.netAmount),
      deductions: hasDeductions
        ? {
            tax: form.deductionTax ? Number(form.deductionTax) : 0,
            pf: form.deductionPf ? Number(form.deductionPf) : 0,
            other: form.deductionOther ? Number(form.deductionOther) : 0,
          }
        : undefined,
    }
  }

  if (normalized === 'INTRADAY_TRADING') {
    return {
      symbol: form.symbol.trim().toUpperCase(),
      quantity: Number(form.quantity),
      buyPrice: Number(form.buyPrice),
      sellPrice: Number(form.sellPrice),
      profitLoss: Number(form.profitLoss),
      brokerage: form.brokerage !== '' ? Number(form.brokerage) : 0,
      tradeDate: form.tradeDate || form.date,
    }
  }

  if (normalized === 'FREELANCING') {
    return {
      clientName: form.clientName.trim(),
      projectName: form.projectName.trim(),
      invoiceNumber: form.invoiceNumber.trim() || undefined,
      paymentMethod: form.paymentMethod.trim(),
    }
  }

  if (normalized === 'YOUTUBE' || normalized === 'INSTAGRAM') {
    return {
      platformHandle: form.platformHandle.trim(),
      contentType: form.contentType.trim(),
      views: form.views !== '' ? Number(form.views) : undefined,
      engagement: form.engagement.trim() || undefined,
      brand: form.brand.trim() || undefined,
    }
  }

  return undefined
}

function EarningFormModalContent({
  mode,
  initialEarning,
  availableTypes,
  onClose,
  onSubmit,
  onCustomTypeCreated,
}: Omit<EarningFormModalProps, 'isOpen'>) {
  const [form, setForm] = useState<FormState>(() => getDefaultFormState(initialEarning))
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const allSelectTypes = Array.from(
    new Set([
      ...PREDEFINED_EARNING_TYPES,
      ...availableTypes,
      ...(initialEarning ? [initialEarning.type.toUpperCase()] : []),
    ]),
  )

  const isAddingCustom = form.selectedTypeOption === ADD_CUSTOM_SENTINEL
  const effectiveType = isAddingCustom
    ? form.customTypeInput.trim()
    : form.selectedTypeOption

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setError(null)
  }

  const handleIntradayPatch = (patch: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...patch }))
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

    if (isAddingCustom && !form.customTypeInput.trim()) {
      setError('Please enter a name for your custom earning type.')
      return
    }

    const parsedAmount = Number(form.amount)
    if (!Number.isFinite(parsedAmount)) {
      setError('Enter a valid amount.')
      return
    }

    setIsSubmitting(true)
    try {
      let resolvedType = effectiveType
      if (isAddingCustom) {
        const typeRes = await createCustomEarningType(effectiveType)
        resolvedType = typeRes.custom.at(-1) ?? effectiveType.trim().toUpperCase()
        onCustomTypeCreated?.(typeRes.all)
      }

      const pendingTag = form.tagInput.trim().toLowerCase().replace(/^#/, '')
      const finalTags =
        pendingTag && !form.tags.includes(pendingTag) ? [...form.tags, pendingTag] : form.tags

      const payload: CreateEarningPayload = {
        type: resolvedType,
        title: form.title.trim(),
        amount: parsedAmount,
        date: form.date,
        isRecurring: form.isRecurring,
        frequency: form.isRecurring
          ? form.frequency === 'one-time'
            ? 'monthly'
            : form.frequency
          : 'one-time',
        source: form.source.trim() || undefined,
        notes: form.notes.trim() || undefined,
        tags: finalTags,
        status: form.status,
        details: buildDetails(resolvedType, form),
      }

      await onSubmit(payload)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save earning.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const normalizedType = effectiveType.trim().toUpperCase()
  const TypeSpecificFields = PREDEFINED_FIELD_COMPONENTS[normalizedType]

  return (
    <DialogPanel className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            {mode === 'create' ? 'Record income' : 'Update income'}
          </p>
          <DialogTitle className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
            {mode === 'create' ? 'Add earning' : `Edit ${initialEarning?.title ?? 'earning'}`}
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

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Earning type" spanFull={!isAddingCustom}>
            <select
              value={form.selectedTypeOption}
              onChange={(e) => {
                const value = e.target.value
                updateField('selectedTypeOption', value)
                if (value === 'INSTAGRAM') {
                  updateField('contentType', 'reels')
                } else if (value === 'YOUTUBE') {
                  updateField('contentType', 'long-form')
                }
              }}
              className={inputClass}
            >
              <optgroup label="Predefined types">
                {PREDEFINED_EARNING_TYPES.map((typeOpt) => (
                  <option key={typeOpt} value={typeOpt}>
                    {formatEarningTypeLabel(typeOpt)}
                  </option>
                ))}
              </optgroup>
              {allSelectTypes.some(
                (t) => !(PREDEFINED_EARNING_TYPES as readonly string[]).includes(t),
              ) && (
                <optgroup label="Custom types">
                  {allSelectTypes
                    .filter((t) => !(PREDEFINED_EARNING_TYPES as readonly string[]).includes(t))
                    .map((customOpt) => (
                      <option key={customOpt} value={customOpt}>
                        {formatEarningTypeLabel(customOpt)}
                      </option>
                    ))}
                </optgroup>
              )}
              <option value={ADD_CUSTOM_SENTINEL}>+ Add Custom Type…</option>
            </select>
          </Field>

          {isAddingCustom && (
            <Field label="New custom type name">
              <input
                required
                value={form.customTypeInput}
                onChange={(e) => updateField('customTypeInput', e.target.value)}
                placeholder="e.g. Rental Income, Dividends, Royalty"
                className={inputClass}
              />
            </Field>
          )}

          <Field label="Title / Description" spanFull>
            <input
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. December Salary or RELIANCE Intraday Trade"
              className={inputClass}
            />
          </Field>

          <Field label="Amount (INR, negative for trading loss)">
            <input
              required
              type="number"
              step="any"
              value={form.amount}
              onChange={(e) => updateField('amount', e.target.value)}
              placeholder="50000"
              className={inputClass}
            />
          </Field>

          <Field label="Earning date">
            <input
              required
              type="date"
              value={form.date}
              onChange={(e) => updateField('date', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Source / Platform (optional)">
            <input
              value={form.source}
              onChange={(e) => updateField('source', e.target.value)}
              placeholder="Company, Upwork, YouTube, Zerodha..."
              className={inputClass}
            />
          </Field>

          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value as EarningStatus)}
              className={inputClass}
            >
              {EARNING_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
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
              Recurring income (salary, retainer, rental, etc.)
            </label>
            {form.isRecurring && (
              <Field label="Frequency">
                <select
                  value={form.frequency === 'one-time' ? 'monthly' : form.frequency}
                  onChange={(e) => updateField('frequency', e.target.value as EarningFrequency)}
                  className={inputClass}
                >
                  {EARNING_FREQUENCIES.filter((f) => f !== 'one-time').map((freq) => (
                    <option key={freq} value={freq}>
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </div>

        {TypeSpecificFields && (
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {formatEarningTypeLabel(normalizedType)} fields
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TypeSpecificFields
                form={form}
                updateField={updateField}
                onIntradayChange={handleIntradayPatch}
              />
            </div>
          </div>
        )}

        {/* Tags input */}
        <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Tags (optional)
          </span>
          <div className="flex gap-2">
            <input
              value={form.tagInput}
              onChange={(e) => updateField('tagInput', e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add tag and press Enter (e.g. passive, tax-deducted)"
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
            placeholder="Payment reference, tax remarks, or trade notes..."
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
            {mode === 'create' ? 'Add earning' : 'Save changes'}
          </button>
        </div>
      </form>
    </DialogPanel>
  )
}

export function EarningFormModal({
  isOpen,
  mode,
  initialEarning,
  availableTypes,
  onClose,
  onSubmit,
  onCustomTypeCreated,
}: EarningFormModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
        <div className="flex min-h-full items-center justify-center">
          {isOpen && (
            <EarningFormModalContent
              key={`${mode}-${initialEarning?.id ?? 'new'}`}
              mode={mode}
              initialEarning={initialEarning}
              availableTypes={availableTypes}
              onClose={onClose}
              onSubmit={onSubmit}
              onCustomTypeCreated={onCustomTypeCreated}
            />
          )}
        </div>
      </div>
    </Dialog>
  )
}
