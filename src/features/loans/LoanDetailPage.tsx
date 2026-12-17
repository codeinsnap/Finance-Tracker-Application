import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  LoaderCircle,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks.ts'
import { ConsentModal } from '../../components/ui/ConsentModal.tsx'
import { FinanceLoader } from '../../components/ui/FinanceLoader.tsx'
import { useCurrency } from '../../contexts/useCurrency.ts'
import { getErrorMessage, isCanceledError } from '../../services/apiError.ts'
import {
  addPaymentToLoan,
  deleteExistingLoan,
  getLoan,
  getLoanTypes,
  updateExistingLoan,
  updatePaymentOnLoan,
} from '../../services/loansApi.ts'
import { addToast } from '../ui/uiSlice.ts'
import {
  PREDEFINED_LOAN_TYPES,
  type CreateLoanPaymentPayload,
  type Loan,
  type LoanPayment,
  type LoanPaymentStatus,
  type UpdateLoanPayload,
} from '../../types/loan.ts'
import {
  ConsentStatusBadge,
  LoanStatusBadge,
  LoanTypeBadge,
} from './components/LoanBadges.tsx'
import { LoanFormModal } from './components/LoanFormModal.tsx'
import { LoanPaymentHistory } from './components/LoanPaymentHistory.tsx'
import { LoanPaymentModal } from './components/LoanPaymentModal.tsx'
import { getLoanTypeMeta } from './components/loanTypeConfig.ts'
import {
  calculateRepaymentProgress,
  formatDate,
  getNextEmiDueDate,
  maskIdentifier,
} from './loanUtils.ts'

export function LoanDetailPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/loans"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to loans
        </Link>
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          Missing loan identifier.
        </div>
      </div>
    )
  }

  return <LoanDetailContent key={id} id={id} />
}

function LoanDetailContent({ id }: Readonly<{ id: string }>) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { formatAmount } = useCurrency()

  const [loan, setLoan] = useState<Loan | null>(null)
  const [availableTypes, setAvailableTypes] = useState<string[]>([...PREDEFINED_LOAN_TYPES])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const [revealSensitive, setRevealSensitive] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isConsentOpen, setIsConsentOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<LoanPayment | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([getLoan(id, controller.signal), getLoanTypes(controller.signal)])
      .then(([item, typesRes]) => {
        if (!controller.signal.aborted) {
          setLoan(item)
          setAvailableTypes(typesRes.all)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isCanceledError(err)) return
        setError(getErrorMessage(err, 'Unable to load loan.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [id, reloadTick])

  const handleEditSubmit = async (payload: UpdateLoanPayload) => {
    if (!loan) return
    setActionError(null)
    const updated = await updateExistingLoan(loan.id, payload)
    setLoan(updated)
    dispatch(addToast({ variant: 'success', message: 'Loan updated.' }))
  }

  const handleCloseLoan = async () => {
    if (!loan || loan.status === 'closed') return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updateExistingLoan(loan.id, {
        status: 'closed',
        currentOutstanding: 0,
        remainingTenureMonths: 0,
      })
      setLoan(updated)
      dispatch(addToast({ variant: 'success', message: 'Loan marked as closed.' }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to close loan.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDelete = async () => {
    if (!loan) return
    setIsMutating(true)
    setActionError(null)
    try {
      await deleteExistingLoan(loan.id)
      dispatch(addToast({ variant: 'info', message: `Deleted "${loan.name}".` }))
      navigate('/loans', { replace: true })
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to delete loan.'))
      setIsMutating(false)
      setIsDeleteOpen(false)
    }
  }

  const handleGrantConsent = async (timestamp: string) => {
    if (!loan) return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updateExistingLoan(loan.id, {
        consentGiven: true,
        consentGivenAt: timestamp,
      })
      setLoan(updated)
      setIsConsentOpen(false)
      setIsEditOpen(true)
      dispatch(addToast({ variant: 'success', message: 'RBI consent granted.' }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to update consent.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handlePaymentSubmit = async (payload: CreateLoanPaymentPayload) => {
    if (!loan) return
    setActionError(null)
    const updated = editingPayment
      ? await updatePaymentOnLoan(loan.id, editingPayment.id, payload)
      : await addPaymentToLoan(loan.id, payload)
    setLoan(updated)
    dispatch(
      addToast({
        variant: 'success',
        message: editingPayment ? 'EMI payment updated.' : 'EMI payment recorded.',
      }),
    )
    setEditingPayment(null)
  }

  const handleUpdatePaymentStatus = async (paymentId: string, status: LoanPaymentStatus) => {
    if (!loan) return
    setIsMutating(true)
    setActionError(null)
    try {
      const updated = await updatePaymentOnLoan(loan.id, paymentId, { status })
      setLoan(updated)
      dispatch(addToast({ variant: 'success', message: `Payment marked as ${status}.` }))
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to update payment status.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleDownloadStatement = () => {
    if (!loan) return
    const header = [
      'Payment Date',
      'EMI Amount',
      'Principal',
      'Interest',
      'Late Fee',
      'Status',
      'Mode',
      'Reference',
      'Running Outstanding',
      'Notes',
    ]
    const rows = loan.payments.map((p) => [
      p.paymentDate,
      String(p.emiAmount),
      String(p.principalComponent ?? ''),
      String(p.interestComponent ?? ''),
      String(p.lateFee ?? 0),
      p.status,
      p.paymentMode,
      p.transactionReference ?? '',
      String(p.outstandingAfterPayment ?? ''),
      (p.notes ?? '').replaceAll('"', '""'),
    ])

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${loan.name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}-statement.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl">
        <FinanceLoader variant="section" subtitle="Loading loan summary & EMI repayment history..." />
      </div>
    )
  }

  if (error || !loan) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          to="/loans"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to loans
        </Link>

        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} />
            {error ?? 'Loan not found'}
          </div>
          <p className="mt-2 text-sm opacity-80">
            The loan record could not be loaded or may have been deleted.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true)
                setError(null)
                setReloadTick((tick) => tick + 1)
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-300 dark:text-slate-950"
            >
              Retry
            </button>
            <Link
              to="/loans"
              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold dark:border-rose-800"
            >
              Return to loans
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const meta = getLoanTypeMeta(loan.type)
  const TypeIcon = meta.icon
  const progress = calculateRepaymentProgress(loan)
  const nextDue = getNextEmiDueDate(loan.emiDueDate, loan.status)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to="/loans"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to loans
        </Link>
      </div>

      {/* Header */}
      <header className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <div className={`grid size-12 shrink-0 place-items-center rounded-2xl ${meta.iconBgClass}`}>
            <TypeIcon size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LoanTypeBadge type={loan.type} />
              <LoanStatusBadge status={loan.status} />
              <ConsentStatusBadge consentGiven={loan.consentGiven} />
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl dark:text-white">
              {loan.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {loan.lender} · Disbursed {formatDate(loan.startDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <div className="md:text-right">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Current outstanding
            </p>
            <p className="mt-0.5 font-display text-3xl font-semibold text-slate-950 dark:text-white">
              {formatAmount(loan.currentOutstanding)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {loan.status === 'active' && (
              <button
                type="button"
                onClick={() => {
                  setEditingPayment(null)
                  setIsPaymentModalOpen(true)
                }}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
              >
                <Plus size={14} />
                Add payment
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Edit3 size={14} />
              Edit loan
            </button>

            {loan.status === 'active' && (
              <button
                type="button"
                onClick={handleCloseLoan}
                disabled={isMutating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <CheckCircle2 size={14} />
                Close loan
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadStatement}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download size={14} />
              Statement
            </button>

            <button
              type="button"
              onClick={() => setIsDeleteOpen(true)}
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        </div>
      </header>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <AlertCircle size={16} />
          {actionError}
        </div>
      )}

      {/* Key Metrics Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-xs font-medium text-slate-400">Current outstanding</p>
          <p className="mt-2.5 font-display text-2xl font-semibold">
            {formatAmount(loan.currentOutstanding)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            of {formatAmount(loan.principalAmount)} principal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly EMI</p>
          <p className="mt-2.5 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {formatAmount(loan.emiAmount)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {nextDue ? `Next due ${formatDate(nextDue)}` : 'Loan settled'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total paid</p>
          <p className="mt-2.5 font-display text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
            {formatAmount(loan.totalPaidAmount)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {loan.totalInterestPaid !== undefined
              ? `${formatAmount(loan.totalInterestPaid)} interest paid`
              : `${progress.toFixed(1)}% principal repaid`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rate & remaining tenure
          </p>
          <p className="mt-2.5 font-display text-2xl font-semibold text-slate-950 dark:text-white">
            {loan.interestRate}% <span className="text-sm font-normal text-slate-400">p.a.</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {loan.interestType} · {loan.remainingTenureMonths} of {loan.tenureMonths} months left
          </p>
        </div>
      </section>

      {/* Loan Information + RBI Consent-Gated Sensitive Identifiers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Loan information
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{meta.description}</p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {progress.toFixed(1)}% principal paid off
          </span>
        </div>

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-amber-400 dark:bg-amber-300"
            style={{ width: `${Math.max(2, progress)}%` }}
          />
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Lender / Bank</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {loan.lender}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Principal sanctioned
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatAmount(loan.principalAmount)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">EMI due day</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              Day {loan.emiDueDate} of every month
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Disbursement date
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatDate(loan.startDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Maturity / End date
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatDate(loan.endDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Collateral / Asset details
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {loan.collateral?.trim() || 'Unsecured / Not specified'}
            </dd>
          </div>
        </dl>

        {/* Sensitive Fields Block (Only shown if consentGiven === true) */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          {loan.consentGiven ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck size={15} />
                  <span>
                    Sensitive loan identifiers (Consented{' '}
                    {loan.consentGivenAt ? `on ${formatDate(loan.consentGivenAt)}` : ''})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealSensitive((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {revealSensitive ? <EyeOff size={13} /> : <Eye size={13} />}
                  {revealSensitive ? 'Mask numbers' : 'Reveal numbers'}
                </button>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Loan account number</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {loan.loanAccountNumber
                      ? revealSensitive
                        ? loan.loanAccountNumber
                        : maskIdentifier(loan.loanAccountNumber)
                      : 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Loan / Sanction number
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {loan.loanNumber
                      ? revealSensitive
                        ? loan.loanNumber
                        : maskIdentifier(loan.loanNumber)
                      : 'Not provided'}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" />
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    Sensitive fields hidden (RBI compliance)
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    User consent has not been granted to store or display Loan Account Number or
                    Sanction Number.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsConsentOpen(true)}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300"
              >
                Grant consent
              </button>
            </div>
          )}
        </div>

        {/* Tags + Notes */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-400">
          <div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <Tag size={13} />
              <span>Tags</span>
            </div>
            {loan.tags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {loan.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-slate-400">No tags attached.</p>
            )}
          </div>

          <div className="flex items-start gap-2">
            <FileText size={14} className="mt-0.5 shrink-0 text-slate-400" />
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-300">Notes</p>
              <p className="mt-1 leading-relaxed">{loan.notes?.trim() || 'No notes added.'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Payment History / EMI Schedule Subsection */}
      <LoanPaymentHistory
        payments={loan.payments}
        isMutating={isMutating}
        canAddPayment={loan.status === 'active'}
        onAddPayment={() => {
          setEditingPayment(null)
          setIsPaymentModalOpen(true)
        }}
        onEditPayment={(payment) => {
          setEditingPayment(payment)
          setIsPaymentModalOpen(true)
        }}
        onUpdatePaymentStatus={handleUpdatePaymentStatus}
      />

      {/* Edit Modal */}
      <LoanFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialLoan={loan}
        availableTypes={availableTypes}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(payload) => handleEditSubmit(payload as UpdateLoanPayload)}
        onCustomTypeCreated={(types) => setAvailableTypes(types)}
      />

      {/* Grant Consent Modal (from Detail page) */}
      <ConsentModal
        isOpen={isConsentOpen}
        onClose={() => setIsConsentOpen(false)}
        onConsent={handleGrantConsent}
      />

      {/* Add / Edit Payment Modal */}
      <LoanPaymentModal
        isOpen={isPaymentModalOpen}
        loanName={loan.name}
        defaultEmiAmount={loan.emiAmount}
        initialPayment={editingPayment}
        onClose={() => {
          setIsPaymentModalOpen(false)
          setEditingPayment(null)
        }}
        onSubmit={handlePaymentSubmit}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <DialogTitle className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Delete loan?
            </DialogTitle>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This will permanently remove{' '}
              <strong className="text-slate-800 dark:text-slate-200">{loan.name}</strong> and all{' '}
              {loan.payments.length} recorded EMI entries.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isMutating}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isMutating && <LoaderCircle size={15} className="animate-spin" />}
                Delete
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  )
}
