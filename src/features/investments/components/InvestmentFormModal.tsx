import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../../services/apiError.ts'
import {
  INVESTMENT_STATUSES,
  INVESTMENT_TYPES,
  type CreateInvestmentPayload,
  type FDDetails,
  type Investment,
  type InvestmentStatus,
  type InvestmentType,
  type MFDetails,
  type NPSDetails,
  type PPFDetails,
  type StockDetails,
  type UpdateInvestmentPayload,
} from '../../../types/investment.ts'
import { INVESTMENT_TYPE_META } from './investmentTypeConfig.ts'

interface InvestmentFormModalProps {
  readonly isOpen: boolean
  readonly mode: 'create' | 'edit'
  readonly initialInvestment?: Investment | null
  readonly onClose: () => void
  readonly onSubmit: (
    payload: CreateInvestmentPayload | UpdateInvestmentPayload,
  ) => Promise<void>
}

interface FormState {
  type: InvestmentType
  name: string
  investedAmount: string
  currentValue: string
  startDate: string
  status: InvestmentStatus
  isRecurring: boolean
  recurringAmount: string
  notes: string
  // FD
  bankName: string
  interestRate: string
  tenureMonths: string
  maturityDate: string
  interestPayout: FDDetails['interestPayout']
  principalAmount: string
  // STOCK
  symbol: string
  exchange: StockDetails['exchange']
  quantity: string
  averageBuyPrice: string
  currentPrice: string
  sector: string
  // MF
  schemeName: string
  fundHouse: string
  folioNumber: string
  units: string
  nav: string
  averagePurchaseNav: string
  mfCategory: MFDetails['category']
  // PPF
  accountNumber: string
  currentBalance: string
  financialYearContribution: string
  ppfInterestRate: string
  ppfMaturityDate: string
  contributionFrequency: PPFDetails['contributionFrequency']
  // NPS
  pran: string
  tier: NPSDetails['tier']
  currentCorpus: string
  contributionAmount: string
  fundManager: string
  allocEquity: string
  allocCorporate: string
  allocGovernment: string
}

function getDefaultFormState(investment?: Investment | null): FormState {
  const today = new Date().toISOString().slice(0, 10)
  const base: FormState = {
    type: investment?.type ?? 'FD',
    name: investment?.name ?? '',
    investedAmount: investment ? String(investment.investedAmount) : '',
    currentValue: investment ? String(investment.currentValue) : '',
    startDate: investment?.startDate ?? today,
    status: investment?.status ?? 'active',
    isRecurring: investment?.isRecurring ?? false,
    recurringAmount: investment?.recurringAmount ? String(investment.recurringAmount) : '',
    notes: investment?.notes ?? '',
    bankName: '',
    interestRate: '7.0',
    tenureMonths: '12',
    maturityDate: '',
    interestPayout: 'on-maturity',
    principalAmount: '',
    symbol: '',
    exchange: 'NSE',
    quantity: '',
    averageBuyPrice: '',
    currentPrice: '',
    sector: '',
    schemeName: '',
    fundHouse: '',
    folioNumber: '',
    units: '',
    nav: '',
    averagePurchaseNav: '',
    mfCategory: 'equity',
    accountNumber: '',
    currentBalance: '',
    financialYearContribution: '',
    ppfInterestRate: '7.1',
    ppfMaturityDate: '',
    contributionFrequency: 'monthly',
    pran: '',
    tier: 'Tier-I',
    currentCorpus: '',
    contributionAmount: '',
    fundManager: '',
    allocEquity: '50',
    allocCorporate: '30',
    allocGovernment: '20',
  }

  if (!investment) return base

  switch (investment.type) {
    case 'FD':
      return {
        ...base,
        bankName: investment.details.bankName,
        interestRate: String(investment.details.interestRate),
        tenureMonths: String(investment.details.tenureMonths),
        maturityDate: investment.details.maturityDate,
        interestPayout: investment.details.interestPayout,
        principalAmount: String(investment.details.principalAmount),
      }
    case 'STOCK':
      return {
        ...base,
        symbol: investment.details.symbol,
        exchange: investment.details.exchange,
        quantity: String(investment.details.quantity),
        averageBuyPrice: String(investment.details.averageBuyPrice),
        currentPrice: String(investment.details.currentPrice),
        sector: investment.details.sector ?? '',
      }
    case 'MF':
      return {
        ...base,
        schemeName: investment.details.schemeName,
        fundHouse: investment.details.fundHouse,
        folioNumber: investment.details.folioNumber,
        units: String(investment.details.units),
        nav: String(investment.details.nav),
        averagePurchaseNav: String(investment.details.averagePurchaseNav),
        mfCategory: investment.details.category,
      }
    case 'PPF':
      return {
        ...base,
        accountNumber: investment.details.accountNumber,
        currentBalance: String(investment.details.currentBalance),
        financialYearContribution: String(investment.details.financialYearContribution),
        ppfInterestRate: String(investment.details.interestRate),
        ppfMaturityDate: investment.details.maturityDate,
        contributionFrequency: investment.details.contributionFrequency,
      }
    case 'NPS':
      return {
        ...base,
        pran: investment.details.pran,
        tier: investment.details.tier,
        currentCorpus: String(investment.details.currentCorpus),
        contributionAmount: String(investment.details.contributionAmount),
        fundManager: investment.details.fundManager,
        allocEquity: String(investment.details.allocation.equity),
        allocCorporate: String(investment.details.allocation.corporate),
        allocGovernment: String(investment.details.allocation.government),
      }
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

interface TypeFieldsProps {
  form: FormState
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}

function FDFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Bank / Institution">
        <input
          required
          value={form.bankName}
          onChange={(e) => updateField('bankName', e.target.value)}
          placeholder="HDFC Bank"
          className={inputClass}
        />
      </Field>
      <Field label="Principal amount (INR)">
        <input
          required
          type="number"
          min="1"
          step="any"
          value={form.principalAmount}
          onChange={(e) => updateField('principalAmount', e.target.value)}
          placeholder="100000"
          className={inputClass}
        />
      </Field>
      <Field label="Interest rate (% p.a.)">
        <input
          required
          type="number"
          min="0"
          step="0.01"
          value={form.interestRate}
          onChange={(e) => updateField('interestRate', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Tenure (months)">
        <input
          required
          type="number"
          min="1"
          value={form.tenureMonths}
          onChange={(e) => updateField('tenureMonths', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Maturity date">
        <input
          required
          type="date"
          value={form.maturityDate}
          onChange={(e) => updateField('maturityDate', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Interest payout">
        <select
          value={form.interestPayout}
          onChange={(e) => updateField('interestPayout', e.target.value as FDDetails['interestPayout'])}
          className={inputClass}
        >
          <option value="on-maturity">On maturity</option>
          <option value="quarterly">Quarterly</option>
          <option value="monthly">Monthly</option>
        </select>
      </Field>
    </>
  )
}

function StockFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Ticker / Symbol">
        <input
          required
          value={form.symbol}
          onChange={(e) => updateField('symbol', e.target.value.toUpperCase())}
          placeholder="TCS"
          className={inputClass}
        />
      </Field>
      <Field label="Exchange">
        <select
          value={form.exchange}
          onChange={(e) => updateField('exchange', e.target.value as StockDetails['exchange'])}
          className={inputClass}
        >
          <option value="NSE">NSE</option>
          <option value="BSE">BSE</option>
        </select>
      </Field>
      <Field label="Quantity (shares)">
        <input
          required
          type="number"
          min="0.0001"
          step="any"
          value={form.quantity}
          onChange={(e) => updateField('quantity', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Average buy price (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.averageBuyPrice}
          onChange={(e) => updateField('averageBuyPrice', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Current market price (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.currentPrice}
          onChange={(e) => updateField('currentPrice', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Sector (optional)">
        <input
          value={form.sector}
          onChange={(e) => updateField('sector', e.target.value)}
          placeholder="Information Technology"
          className={inputClass}
        />
      </Field>
    </>
  )
}

function MFFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="Scheme name" spanFull>
        <input
          required
          value={form.schemeName}
          onChange={(e) => updateField('schemeName', e.target.value)}
          placeholder="Parag Parikh Flexi Cap Fund - Direct Plan Growth"
          className={inputClass}
        />
      </Field>
      <Field label="Fund house">
        <input
          required
          value={form.fundHouse}
          onChange={(e) => updateField('fundHouse', e.target.value)}
          placeholder="PPFAS Mutual Fund"
          className={inputClass}
        />
      </Field>
      <Field label="Folio number">
        <input
          required
          value={form.folioNumber}
          onChange={(e) => updateField('folioNumber', e.target.value)}
          placeholder="10294857/14"
          className={inputClass}
        />
      </Field>
      <Field label="Category">
        <select
          value={form.mfCategory}
          onChange={(e) => updateField('mfCategory', e.target.value as MFDetails['category'])}
          className={inputClass}
        >
          <option value="equity">Equity</option>
          <option value="index">Index</option>
          <option value="elss">ELSS</option>
          <option value="hybrid">Hybrid</option>
          <option value="debt">Debt</option>
          <option value="liquid">Liquid</option>
        </select>
      </Field>
      <Field label="Units held">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.units}
          onChange={(e) => updateField('units', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Current NAV (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.nav}
          onChange={(e) => updateField('nav', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Average purchase NAV (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.averagePurchaseNav}
          onChange={(e) => updateField('averagePurchaseNav', e.target.value)}
          className={inputClass}
        />
      </Field>
    </>
  )
}

function PPFFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="PPF account number">
        <input
          required
          value={form.accountNumber}
          onChange={(e) => updateField('accountNumber', e.target.value)}
          placeholder="PPF-3902847165"
          className={inputClass}
        />
      </Field>
      <Field label="Current balance (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.currentBalance}
          onChange={(e) => updateField('currentBalance', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Financial year contribution (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.financialYearContribution}
          onChange={(e) => updateField('financialYearContribution', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Interest rate (% p.a.)">
        <input
          required
          type="number"
          min="0"
          step="0.01"
          value={form.ppfInterestRate}
          onChange={(e) => updateField('ppfInterestRate', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Maturity date">
        <input
          required
          type="date"
          value={form.ppfMaturityDate}
          onChange={(e) => updateField('ppfMaturityDate', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Contribution frequency">
        <select
          value={form.contributionFrequency}
          onChange={(e) =>
            updateField('contributionFrequency', e.target.value as PPFDetails['contributionFrequency'])
          }
          className={inputClass}
        >
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
          <option value="flexible">Flexible</option>
        </select>
      </Field>
    </>
  )
}

function NPSFields({ form, updateField }: Readonly<TypeFieldsProps>) {
  return (
    <>
      <Field label="PRAN">
        <input
          required
          value={form.pran}
          onChange={(e) => updateField('pran', e.target.value)}
          placeholder="110048295731"
          className={inputClass}
        />
      </Field>
      <Field label="Tier">
        <select
          value={form.tier}
          onChange={(e) => updateField('tier', e.target.value as NPSDetails['tier'])}
          className={inputClass}
        >
          <option value="Tier-I">Tier-I</option>
          <option value="Tier-II">Tier-II</option>
        </select>
      </Field>
      <Field label="Fund manager" spanFull>
        <input
          required
          value={form.fundManager}
          onChange={(e) => updateField('fundManager', e.target.value)}
          placeholder="HDFC Pension Management Co."
          className={inputClass}
        />
      </Field>
      <Field label="Current corpus (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.currentCorpus}
          onChange={(e) => updateField('currentCorpus', e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Contribution amount (INR)">
        <input
          required
          type="number"
          min="0"
          step="any"
          value={form.contributionAmount}
          onChange={(e) => updateField('contributionAmount', e.target.value)}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Field label="Equity %">
          <input
            required
            type="number"
            min="0"
            max="100"
            value={form.allocEquity}
            onChange={(e) => updateField('allocEquity', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Corporate %">
          <input
            required
            type="number"
            min="0"
            max="100"
            value={form.allocCorporate}
            onChange={(e) => updateField('allocCorporate', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Government %">
          <input
            required
            type="number"
            min="0"
            max="100"
            value={form.allocGovernment}
            onChange={(e) => updateField('allocGovernment', e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
    </>
  )
}

const TYPE_FIELD_COMPONENTS: Record<InvestmentType, React.ComponentType<TypeFieldsProps>> = {
  FD: FDFields,
  STOCK: StockFields,
  MF: MFFields,
  PPF: PPFFields,
  NPS: NPSFields,
}

function buildPayload(form: FormState): CreateInvestmentPayload {
  const common = {
    name: form.name.trim(),
    investedAmount: Number(form.investedAmount),
    currentValue: Number(form.currentValue),
    startDate: form.startDate,
    status: form.status,
    isRecurring: form.isRecurring,
    recurringAmount: form.isRecurring && form.recurringAmount ? Number(form.recurringAmount) : undefined,
    notes: form.notes.trim() || undefined,
  }

  switch (form.type) {
    case 'FD':
      return {
        ...common,
        type: 'FD',
        details: {
          bankName: form.bankName.trim(),
          interestRate: Number(form.interestRate),
          tenureMonths: Number(form.tenureMonths),
          maturityDate: form.maturityDate,
          interestPayout: form.interestPayout,
          principalAmount: Number(form.principalAmount),
        },
      }
    case 'STOCK':
      return {
        ...common,
        type: 'STOCK',
        details: {
          symbol: form.symbol.trim().toUpperCase(),
          exchange: form.exchange,
          quantity: Number(form.quantity),
          averageBuyPrice: Number(form.averageBuyPrice),
          currentPrice: Number(form.currentPrice),
          sector: form.sector.trim() || undefined,
        },
      }
    case 'MF':
      return {
        ...common,
        type: 'MF',
        details: {
          schemeName: form.schemeName.trim(),
          fundHouse: form.fundHouse.trim(),
          folioNumber: form.folioNumber.trim(),
          units: Number(form.units),
          nav: Number(form.nav),
          averagePurchaseNav: Number(form.averagePurchaseNav),
          category: form.mfCategory,
        },
      }
    case 'PPF':
      return {
        ...common,
        type: 'PPF',
        details: {
          accountNumber: form.accountNumber.trim(),
          currentBalance: Number(form.currentBalance),
          financialYearContribution: Number(form.financialYearContribution),
          interestRate: Number(form.ppfInterestRate),
          maturityDate: form.ppfMaturityDate,
          contributionFrequency: form.contributionFrequency,
        },
      }
    case 'NPS':
      return {
        ...common,
        type: 'NPS',
        details: {
          pran: form.pran.trim(),
          tier: form.tier,
          currentCorpus: Number(form.currentCorpus),
          contributionAmount: Number(form.contributionAmount),
          fundManager: form.fundManager.trim(),
          allocation: {
            equity: Number(form.allocEquity),
            corporate: Number(form.allocCorporate),
            government: Number(form.allocGovernment),
          },
        },
      }
  }
}

function InvestmentFormModalContent({
  mode,
  initialInvestment,
  onClose,
  onSubmit,
}: Omit<InvestmentFormModalProps, 'isOpen'>) {
  const [form, setForm] = useState<FormState>(() => getDefaultFormState(initialInvestment))
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (form.type === 'NPS') {
      const allocSum = Number(form.allocEquity) + Number(form.allocCorporate) + Number(form.allocGovernment)
      if (Math.abs(allocSum - 100) > 0.01) {
        setError('NPS asset allocation (Equity + Corporate + Government) must total 100%.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload = buildPayload(form)
      await onSubmit(payload)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save investment.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const TypeSpecificFields = TYPE_FIELD_COMPONENTS[form.type]

  return (
    <DialogPanel className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            {mode === 'create' ? 'New holding' : 'Update holding'}
          </p>
          <DialogTitle className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
            {mode === 'create' ? 'Add investment' : `Edit ${initialInvestment?.name ?? 'investment'}`}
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
        {mode === 'create' && (
          <div>
            <span className="mb-2 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Investment type
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {INVESTMENT_TYPES.map((typeOption) => {
                const meta = INVESTMENT_TYPE_META[typeOption]
                const Icon = meta.icon
                const active = form.type === typeOption
                return (
                  <button
                    key={typeOption}
                    type="button"
                    onClick={() => updateField('type', typeOption)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-300 dark:bg-amber-300/15 dark:text-amber-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon size={16} />
                    {typeOption}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Investment name / title" spanFull>
            <input
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. HDFC Bank 3-Year FD or Parag Parikh Flexi Cap"
              className={inputClass}
            />
          </Field>
          <Field label="Invested amount (INR)">
            <input
              required
              type="number"
              min="0"
              step="any"
              value={form.investedAmount}
              onChange={(e) => updateField('investedAmount', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Current value (INR)">
            <input
              required
              type="number"
              min="0"
              step="any"
              value={form.currentValue}
              onChange={(e) => updateField('currentValue', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Start date">
            <input
              required
              type="date"
              value={form.startDate}
              onChange={(e) => updateField('startDate', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value as InvestmentStatus)}
              className={inputClass}
            >
              {INVESTMENT_STATUSES.map((statusOption) => (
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
                onChange={(e) => updateField('isRecurring', e.target.checked)}
                className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
              />
              Recurring monthly investment (SIP / recurring deposit)
            </label>
            {form.isRecurring && (
              <Field label="Monthly recurring amount (INR)">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={form.recurringAmount}
                  onChange={(e) => updateField('recurringAmount', e.target.value)}
                  placeholder="10000"
                  className={inputClass}
                />
              </Field>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {INVESTMENT_TYPE_META[form.type].label} fields
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <TypeSpecificFields form={form} updateField={updateField} />
          </div>
        </div>

        <Field label="Notes (optional)">
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            placeholder="Tax notes, goal alignment, or maturity instructions..."
            className={inputClass}
          />
        </Field>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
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
            {mode === 'create' ? 'Add investment' : 'Save changes'}
          </button>
        </div>
      </form>
    </DialogPanel>
  )
}

export function InvestmentFormModal({
  isOpen,
  mode,
  initialInvestment,
  onClose,
  onSubmit,
}: InvestmentFormModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
        <div className="flex min-h-full items-center justify-center">
          {isOpen && (
            <InvestmentFormModalContent
              key={`${mode}-${initialInvestment?.id ?? 'new'}`}
              mode={mode}
              initialInvestment={initialInvestment}
              onClose={onClose}
              onSubmit={onSubmit}
            />
          )}
        </div>
      </div>
    </Dialog>
  )
}
