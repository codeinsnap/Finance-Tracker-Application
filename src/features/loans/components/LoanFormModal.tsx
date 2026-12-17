import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { LoaderCircle, Plus, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { ConsentModal } from '../../../components/ui/ConsentModal.tsx'
import { getErrorMessage } from '../../../services/apiError.ts'
import { createCustomLoanType } from '../../../services/loansApi.ts'
import {
  LOAN_INTEREST_TYPES,
  LOAN_STATUSES,
  PREDEFINED_LOAN_TYPES,
  type CreateLoanPayload,
  type Loan,
  type LoanInterestType,
  type LoanStatus,
  type UpdateLoanPayload,
} from '../../../types/loan.ts'
import { formatDate, formatLoanTypeLabel } from '../loanUtils.ts'

const ADD_CUSTOM_SENTINEL = '__ADD_CUSTOM__'

interface LoanFormModalProps {
  readonly isOpen: boolean
  readonly mode: 'create' | 'edit'
  readonly initialLoan?: Loan | null
  readonly availableTypes: string[]
  readonly onClose: () => void
  readonly onSubmit: (payload: CreateLoanPayload | UpdateLoanPayload) => Promise<void>
  readonly onCustomTypeCreated?: (types: string[]) => void
}

interface FormState {
  selectedTypeOption: string
  customTypeInput: string
  name: string
  lender: string
  loanAccountNumber: string
  loanNumber: string
  principalAmount: string
  currentOutstanding: string
  interestRate: string
  interestType: LoanInterestType
  emiAmount: string
  emiDueDate: string
  tenureMonths: string
  remainingTenureMonths: string
  startDate: string
  endDate: string
  status: LoanStatus
  totalPaidAmount: string
  totalInterestPaid: string
  collateral: string
  notes: string
  tags: string[]
  tagInput: string
  consentGiven: boolean
  consentGivenAt: string | null
}

function getDefaultFormState(loan?: Loan | null): FormState {
  const today = new Date().toISOString().slice(0, 10)
  const fiveYearsLater = new Date(new Date().setFullYear(new Date().getFullYear() + 5))
    .toISOString()
    .slice(0, 10)

  return {
    selectedTypeOption: loan?.type ?? 'HOME_LOAN',
    customTypeInput: '',
    name: loan?.name ?? '',
    lender: loan?.lender ?? '',
    loanAccountNumber: loan?.consentGiven ? (loan.loanAccountNumber ?? '') : '',
    loanNumber: loan?.consentGiven ? (loan.loanNumber ?? '') : '',
    principalAmount: loan ? String(loan.principalAmount) : '',
    currentOutstanding: loan ? String(loan.currentOutstanding) : '',
    interestRate: loan ? String(loan.interestRate) : '8.75',
    interestType: loan?.interestType ?? 'floating',
    emiAmount: loan ? String(loan.emiAmount) : '',
    emiDueDate: loan ? String(loan.emiDueDate) : '5',
    tenureMonths: loan ? String(loan.tenureMonths) : '60',
    remainingTenureMonths: loan ? String(loan.remainingTenureMonths) : '60',
    startDate: loan?.startDate ?? today,
    endDate: loan?.endDate ?? fiveYearsLater,
    status: loan?.status ?? 'active',
    totalPaidAmount: loan ? String(loan.totalPaidAmount) : '0',
    totalInterestPaid: loan?.totalInterestPaid !== undefined ? String(loan.totalInterestPaid) : '0',
    collateral: loan?.collateral ?? '',
    notes: loan?.notes ?? '',
    tags: loan?.tags ? [...loan.tags] : [],
    tagInput: '',
    consentGiven: loan?.consentGiven ?? false,
    consentGivenAt: loan?.consentGivenAt ?? null,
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

function LoanFormModalContent({
  mode,
  initialLoan,
  availableTypes,
  onClose,
  onSubmit,
  onCustomTypeCreated,
}: Omit<LoanFormModalProps, 'isOpen'>) {
  const [step, setStep] = useState<'consent' | 'form'>(() =>
    mode === 'create' ? 'consent' : 'form',
  )
  const [consentChecked, setConsentChecked] = useState(false)
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false)

  const [form, setForm] = useState<FormState>(() => getDefaultFormState(initialLoan))
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const allSelectTypes = Array.from(
    new Set([
      ...PREDEFINED_LOAN_TYPES,
      ...availableTypes,
      ...(initialLoan ? [initialLoan.type.toUpperCase()] : []),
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

  const handleConsentContinue = (granted: boolean) => {
    setForm((current) => ({
      ...current,
      consentGiven: granted,
      consentGivenAt: granted ? new Date().toISOString() : null,
      loanAccountNumber: granted ? current.loanAccountNumber : '',
      loanNumber: granted ? current.loanNumber : '',
    }))
    setStep('form')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (isAddingCustom && !form.customTypeInput.trim()) {
      setError('Please enter a name for your custom loan type.')
      return
    }

    const dueDay = Number(form.emiDueDate)
    if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) {
      setError('EMI due day must be between 1 and 31.')
      return
    }

    setIsSubmitting(true)
    try {
      let resolvedType = effectiveType
      if (isAddingCustom) {
        const typeRes = await createCustomLoanType(effectiveType)
        resolvedType = typeRes.custom.at(-1) ?? effectiveType.trim().toUpperCase()
        onCustomTypeCreated?.(typeRes.all)
      }

      const pendingTag = form.tagInput.trim().toLowerCase().replace(/^#/, '')
      const finalTags =
        pendingTag && !form.tags.includes(pendingTag) ? [...form.tags, pendingTag] : form.tags

      const payload: CreateLoanPayload = {
        type: resolvedType,
        name: form.name.trim(),
        lender: form.lender.trim(),
        loanAccountNumber: form.consentGiven ? form.loanAccountNumber.trim() || undefined : undefined,
        loanNumber: form.consentGiven ? form.loanNumber.trim() || undefined : undefined,
        principalAmount: Number(form.principalAmount),
        currentOutstanding: Number(form.currentOutstanding),
        interestRate: Number(form.interestRate),
        interestType: form.interestType,
        emiAmount: Number(form.emiAmount),
        emiDueDate: dueDay,
        tenureMonths: Number(form.tenureMonths),
        remainingTenureMonths: Number(form.remainingTenureMonths),
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
        totalPaidAmount: Number(form.totalPaidAmount || 0),
        totalInterestPaid: form.totalInterestPaid !== '' ? Number(form.totalInterestPaid) : undefined,
        collateral: form.collateral.trim() || undefined,
        notes: form.notes.trim() || undefined,
        tags: finalTags,
        consentGiven: form.consentGiven,
        consentGivenAt: form.consentGiven ? (form.consentGivenAt ?? new Date().toISOString()) : null,
      }

      await onSubmit(payload)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save loan.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (step === 'consent') {
    return (
      <DialogPanel className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-300/15 dark:text-amber-300">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
                Step 1 of 2 · RBI Compliance
              </p>
              <DialogTitle className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
                Sensitive Loan Data Consent
              </DialogTitle>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Before adding sensitive loan identifiers (such as your <strong>Loan Account Number</strong>{' '}
            and <strong>Loan / Sanction Number</strong>), please confirm your explicit consent in
            accordance with RBI data protection guidelines.
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              How your consent works:
            </p>
            <ul className="mt-2 space-y-1.5">
              <li>• Granting consent unlocks fields for Loan Account Number and Sanction Number.</li>
              <li>• Declining keeps those fields hidden and never stores restricted identifiers.</li>
              <li>• You can update or revoke consent at any time from the loan edit view.</li>
            </ul>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/40">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
            />
            <span>
              I give explicit consent to store sensitive loan account and sanction numbers for my
              personal loan tracking.
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleConsentContinue(false)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Continue without sensitive fields
          </button>
          <button
            type="button"
            onClick={() => handleConsentContinue(true)}
            disabled={!consentChecked}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <ShieldCheck size={14} />
            Grant consent & continue
          </button>
        </div>
      </DialogPanel>
    )
  }

  return (
    <DialogPanel className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            {mode === 'create' ? 'Step 2 of 2 · New liability' : 'Update loan'}
          </p>
          <DialogTitle className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
            {mode === 'create' ? 'Add loan' : `Edit ${initialLoan?.name ?? 'loan'}`}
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
          <Field label="Loan type" spanFull={!isAddingCustom}>
            <select
              value={form.selectedTypeOption}
              onChange={(e) => updateField('selectedTypeOption', e.target.value)}
              className={inputClass}
            >
              <optgroup label="Predefined loan types">
                {PREDEFINED_LOAN_TYPES.map((typeOpt) => (
                  <option key={typeOpt} value={typeOpt}>
                    {formatLoanTypeLabel(typeOpt)}
                  </option>
                ))}
              </optgroup>
              {allSelectTypes.some(
                (t) => !(PREDEFINED_LOAN_TYPES as readonly string[]).includes(t),
              ) && (
                <optgroup label="Custom loan types">
                  {allSelectTypes
                    .filter((t) => !(PREDEFINED_LOAN_TYPES as readonly string[]).includes(t))
                    .map((customOpt) => (
                      <option key={customOpt} value={customOpt}>
                        {formatLoanTypeLabel(customOpt)}
                      </option>
                    ))}
                </optgroup>
              )}
              <option value={ADD_CUSTOM_SENTINEL}>+ Add Custom Type…</option>
            </select>
          </Field>

          {isAddingCustom && (
            <Field label="Custom loan type name">
              <input
                required
                value={form.customTypeInput}
                onChange={(e) => updateField('customTypeInput', e.target.value)}
                placeholder="e.g. Solar Equipment Loan"
                className={inputClass}
              />
            </Field>
          )}

          <Field label="Loan name / title" spanFull>
            <input
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. HDFC Home Loan - Andheri"
              className={inputClass}
            />
          </Field>

          <Field label="Lender / Bank name">
            <input
              required
              value={form.lender}
              onChange={(e) => updateField('lender', e.target.value)}
              placeholder="HDFC Bank"
              className={inputClass}
            />
          </Field>

          <Field label="Loan status">
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value as LoanStatus)}
              className={inputClass}
            >
              {LOAN_STATUSES.map((statusOpt) => (
                <option key={statusOpt} value={statusOpt}>
                  {statusOpt.charAt(0).toUpperCase() + statusOpt.slice(1)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {/* Sensitive Fields Section (Gated by Explicit Consent) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {form.consentGiven ? (
                <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldAlert size={16} className="text-amber-600 dark:text-amber-300" />
              )}
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Sensitive Identifiers (RBI Consent)
              </span>
            </div>

            {form.consentGiven ? (
              <button
                type="button"
                onClick={() => handleConsentContinue(false)}
                className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Revoke consent & clear
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsConsentDialogOpen(true)}
                className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-300"
              >
                Grant consent to enter
              </button>
            )}
          </div>

          {form.consentGiven ? (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Loan account number">
                <input
                  value={form.loanAccountNumber}
                  onChange={(e) => updateField('loanAccountNumber', e.target.value)}
                  placeholder="HL-9048271650"
                  className={inputClass}
                />
              </Field>
              <Field label="Loan / Sanction number">
                <input
                  value={form.loanNumber}
                  onChange={(e) => updateField('loanNumber', e.target.value)}
                  placeholder="SANC-MH-2024-8812"
                  className={inputClass}
                />
              </Field>
              {form.consentGivenAt && (
                <p className="text-[11px] text-emerald-700 sm:col-span-2 dark:text-emerald-300">
                  Consent recorded on {formatDate(form.consentGivenAt)}.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Consent is required before storing Loan Account Number or Sanction Number. These fields
              are hidden and will not be saved.
            </p>
          )}
        </div>

        {/* Financial & Schedule Fields */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Principal amount (INR)">
            <input
              required
              type="number"
              min="1"
              step="any"
              value={form.principalAmount}
              onChange={(e) => {
                const val = e.target.value
                setForm((current) => ({
                  ...current,
                  principalAmount: val,
                  currentOutstanding:
                    mode === 'create' && current.currentOutstanding === '' ? val : current.currentOutstanding,
                }))
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Current outstanding (INR)">
            <input
              required
              type="number"
              min="0"
              step="any"
              value={form.currentOutstanding}
              onChange={(e) => updateField('currentOutstanding', e.target.value)}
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
          <Field label="Interest type">
            <select
              value={form.interestType}
              onChange={(e) => updateField('interestType', e.target.value as LoanInterestType)}
              className={inputClass}
            >
              {LOAN_INTEREST_TYPES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Monthly EMI amount (INR)">
            <input
              required
              type="number"
              min="1"
              step="any"
              value={form.emiAmount}
              onChange={(e) => updateField('emiAmount', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="EMI due day of month (1-31)">
            <input
              required
              type="number"
              min="1"
              max="31"
              value={form.emiDueDate}
              onChange={(e) => updateField('emiDueDate', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Original tenure (months)">
            <input
              required
              type="number"
              min="1"
              value={form.tenureMonths}
              onChange={(e) => updateField('tenureMonths', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Remaining tenure (months)">
            <input
              required
              type="number"
              min="0"
              value={form.remainingTenureMonths}
              onChange={(e) => updateField('remainingTenureMonths', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Disbursement / Start date">
            <input
              required
              type="date"
              value={form.startDate}
              onChange={(e) => updateField('startDate', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Maturity / End date">
            <input
              required
              type="date"
              value={form.endDate}
              onChange={(e) => updateField('endDate', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Total paid so far (INR)">
            <input
              type="number"
              min="0"
              step="any"
              value={form.totalPaidAmount}
              onChange={(e) => updateField('totalPaidAmount', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Total interest paid (INR, optional)">
            <input
              type="number"
              min="0"
              step="any"
              value={form.totalInterestPaid}
              onChange={(e) => updateField('totalInterestPaid', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Collateral / Asset details (optional)" spanFull>
            <input
              value={form.collateral}
              onChange={(e) => updateField('collateral', e.target.value)}
              placeholder="e.g. Property address or vehicle registration"
              className={inputClass}
            />
          </Field>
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
              placeholder="Add tag and press Enter (e.g. housing, 80c)"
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
            placeholder="Prepayment terms, moratorium notes, or foreclosure fee info..."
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
            {mode === 'create' ? 'Create loan' : 'Save changes'}
          </button>
        </div>
      </form>

      <ConsentModal
        isOpen={isConsentDialogOpen}
        onClose={() => setIsConsentDialogOpen(false)}
        onDecline={() => {
          handleConsentContinue(false)
          setIsConsentDialogOpen(false)
        }}
        onConsent={(timestamp) => {
          setForm((current) => ({
            ...current,
            consentGiven: true,
            consentGivenAt: timestamp,
          }))
          setIsConsentDialogOpen(false)
        }}
      />
    </DialogPanel>
  )
}

export function LoanFormModal({
  isOpen,
  mode,
  initialLoan,
  availableTypes,
  onClose,
  onSubmit,
  onCustomTypeCreated,
}: LoanFormModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
        <div className="flex min-h-full items-center justify-center">
          {isOpen && (
            <LoanFormModalContent
              key={`${mode}-${initialLoan?.id ?? 'new'}`}
              mode={mode}
              initialLoan={initialLoan}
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
