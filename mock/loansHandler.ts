import {
  PREDEFINED_LOAN_TYPES,
  type CreateLoanPayload,
  type CreateLoanPaymentPayload,
  type Loan,
  type LoanFilters,
  type LoanListResponse,
  type LoanPayment,
  type LoanSummary,
  type LoanTypesResponse,
  type UpdateLoanPayload,
  type UpdateLoanPaymentPayload,
} from '../src/types/loan.ts'

export function normalizeLoanType(rawType: string): string {
  const cleaned = rawType
    .trim()
    .toUpperCase()
    .replaceAll(/[^A-Z0-9]+/g, '_')
    .replaceAll(/^_+|_+$/g, '')
  return cleaned || 'OTHER'
}

export function getLoanTypesSummary(
  records: Loan[],
  customTypesStore: string[] = [],
): LoanTypesResponse {
  const predefined = [...PREDEFINED_LOAN_TYPES]
  const predefinedSet = new Set<string>(predefined)
  const customSet = new Set<string>()

  for (const type of customTypesStore) {
    const normalized = normalizeLoanType(type)
    if (!predefinedSet.has(normalized)) {
      customSet.add(normalized)
    }
  }

  for (const record of records) {
    const normalized = normalizeLoanType(record.type)
    if (!predefinedSet.has(normalized)) {
      customSet.add(normalized)
    }
  }

  const custom = [...customSet].sort((a, b) => a.localeCompare(b))
  return {
    predefined,
    custom,
    all: [...predefined, ...custom],
  }
}

export function hasOverduePayment(loan: Loan): boolean {
  return loan.status === 'active' && loan.payments.some((payment) => payment.status === 'overdue')
}

export function calculateLoanSummary(items: Loan[]): LoanSummary {
  const activeLoans = items.filter((loan) => loan.status === 'active')
  const totalOutstanding = activeLoans.reduce((sum, loan) => sum + loan.currentOutstanding, 0)
  const totalMonthlyEmi = activeLoans.reduce((sum, loan) => sum + loan.emiAmount, 0)
  const overdueLoanCount = activeLoans.filter(hasOverduePayment).length

  return {
    totalOutstanding,
    totalMonthlyEmi,
    activeCount: activeLoans.length,
    overdueLoanCount,
    totalLoans: items.length,
  }
}

function getSearchableText(loan: Loan): string {
  const parts: string[] = [
    loan.name,
    loan.lender,
    loan.type,
    loan.status,
    loan.collateral ?? '',
    loan.notes ?? '',
    ...loan.tags,
  ]

  // Only allow searching sensitive identifiers when user consent is explicitly granted
  if (loan.consentGiven) {
    if (loan.loanAccountNumber) parts.push(loan.loanAccountNumber)
    if (loan.loanNumber) parts.push(loan.loanNumber)
  }

  return parts.join(' ').toLowerCase()
}

export function listLoans(
  records: Loan[],
  filters: LoanFilters = {},
  customTypesStore: string[] = [],
): LoanListResponse {
  const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''
  const normalizedType =
    filters.type && filters.type !== 'ALL' ? normalizeLoanType(filters.type) : null
  const normalizedLender = filters.lender?.trim().toLowerCase() ?? ''

  const filtered = records.filter((loan) => {
    if (normalizedType && normalizeLoanType(loan.type) !== normalizedType) {
      return false
    }
    if (filters.status && filters.status !== 'ALL' && loan.status !== filters.status) {
      return false
    }
    if (
      normalizedLender &&
      normalizedLender !== 'all' &&
      loan.lender.toLowerCase() !== normalizedLender
    ) {
      return false
    }
    if (
      filters.outstandingMin !== undefined &&
      Number.isFinite(filters.outstandingMin) &&
      loan.currentOutstanding < filters.outstandingMin
    ) {
      return false
    }
    if (
      filters.outstandingMax !== undefined &&
      Number.isFinite(filters.outstandingMax) &&
      loan.currentOutstanding > filters.outstandingMax
    ) {
      return false
    }
    if (normalizedSearch && !getSearchableText(loan).includes(normalizedSearch)) {
      return false
    }
    return true
  })

  const sorted = [...filtered].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1
    if (a.status !== 'active' && b.status === 'active') return 1
    return b.currentOutstanding - a.currentOutstanding
  })

  const typesSummary = getLoanTypesSummary(records, customTypesStore)
  const availableLenders = [...new Set(records.map((loan) => loan.lender))].sort((a, b) =>
    a.localeCompare(b),
  )

  return {
    items: sorted,
    summary: calculateLoanSummary(sorted),
    availableTypes: typesSummary.all,
    availableLenders,
  }
}

export function getLoanById(records: Loan[], id: string): Loan | null {
  return records.find((item) => item.id === id) ?? null
}

function generateId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function enforceRbiConsentOnFields(
  consentGiven: boolean,
  consentGivenAt: string | null | undefined,
  loanAccountNumber?: string,
  loanNumber?: string,
): {
  consentGiven: boolean
  consentGivenAt: string | null
  loanAccountNumber?: string
  loanNumber?: string
} {
  const acct = loanAccountNumber?.trim() || undefined
  const num = loanNumber?.trim() || undefined

  if (!consentGiven) {
    if (acct || num) {
      throw new Error(
        'Explicit consent is required under RBI guidelines before storing loan account or sanction numbers.',
      )
    }
    return {
      consentGiven: false,
      consentGivenAt: null,
      loanAccountNumber: undefined,
      loanNumber: undefined,
    }
  }

  return {
    consentGiven: true,
    consentGivenAt: consentGivenAt || new Date().toISOString(),
    loanAccountNumber: acct,
    loanNumber: num,
  }
}

export function createLoan(
  records: Loan[],
  payload: CreateLoanPayload,
  customTypesStore: string[] = [],
): {
  records: Loan[]
  created: Loan
  customTypes: string[]
} {
  const now = new Date().toISOString()
  const normalizedType = normalizeLoanType(payload.type)
  const id = generateId(`loan-${normalizedType.toLowerCase().slice(0, 5)}`)

  const consentedFields = enforceRbiConsentOnFields(
    payload.consentGiven,
    payload.consentGivenAt,
    payload.loanAccountNumber,
    payload.loanNumber,
  )

  const payments: LoanPayment[] = (payload.payments ?? []).map((payment) => ({
    ...payment,
    id: generateId('pay'),
    loanId: id,
    createdAt: now,
  }))

  const created: Loan = {
    ...payload,
    ...consentedFields,
    id,
    type: normalizedType,
    tags: payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
    payments,
    createdAt: now,
    updatedAt: now,
  }

  const nextRecords = [created, ...records]
  const nextTypes = getLoanTypesSummary(nextRecords, customTypesStore).custom

  return {
    records: nextRecords,
    created,
    customTypes: nextTypes,
  }
}

export function updateLoan(
  records: Loan[],
  id: string,
  payload: UpdateLoanPayload,
  customTypesStore: string[] = [],
): {
  records: Loan[]
  updated: Loan | null
  customTypes: string[]
} {
  const existing = records.find((item) => item.id === id)
  if (!existing) {
    return { records, updated: null, customTypes: customTypesStore }
  }

  const now = new Date().toISOString()
  const nextType = payload.type ? normalizeLoanType(payload.type) : existing.type
  const nextConsent = payload.consentGiven ?? existing.consentGiven
  const nextAcct =
    payload.loanAccountNumber !== undefined ? payload.loanAccountNumber : existing.loanAccountNumber
  const nextNum = payload.loanNumber !== undefined ? payload.loanNumber : existing.loanNumber

  // If user revokes consent, automatically purge sensitive fields rather than retaining unconsented data
  const sanitizedAcct = payload.consentGiven === false ? undefined : nextAcct
  const sanitizedNum = payload.consentGiven === false ? undefined : nextNum

  const consentedFields = enforceRbiConsentOnFields(
    nextConsent,
    payload.consentGivenAt !== undefined ? payload.consentGivenAt : existing.consentGivenAt,
    sanitizedAcct,
    sanitizedNum,
  )

  const nextStatus = payload.status ?? existing.status
  const nextOutstanding =
    nextStatus === 'closed' || nextStatus === 'foreclosed'
      ? 0
      : (payload.currentOutstanding ?? existing.currentOutstanding)
  const nextRemainingTenure =
    nextStatus === 'closed' || nextStatus === 'foreclosed'
      ? 0
      : (payload.remainingTenureMonths ?? existing.remainingTenureMonths)

  const updated: Loan = {
    ...existing,
    ...payload,
    ...consentedFields,
    id: existing.id,
    type: nextType,
    status: nextStatus,
    currentOutstanding: nextOutstanding,
    remainingTenureMonths: nextRemainingTenure,
    tags: payload.tags
      ? payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)
      : existing.tags,
    payments: existing.payments,
    createdAt: existing.createdAt,
    updatedAt: now,
  }

  const nextRecords = records.map((item) => (item.id === id ? updated : item))
  const nextTypes = getLoanTypesSummary(nextRecords, customTypesStore).custom

  return {
    records: nextRecords,
    updated,
    customTypes: nextTypes,
  }
}

export function deleteLoan(records: Loan[], id: string): {
  records: Loan[]
  deleted: boolean
} {
  const exists = records.some((item) => item.id === id)
  if (!exists) {
    return { records, deleted: false }
  }
  return {
    records: records.filter((item) => item.id !== id),
    deleted: true,
  }
}

export function addLoanPayment(
  records: Loan[],
  loanId: string,
  payload: CreateLoanPaymentPayload,
): { records: Loan[]; updated: Loan | null } {
  const existing = records.find((item) => item.id === loanId)
  if (!existing) {
    return { records, updated: null }
  }

  const emiAmount = Number(payload.emiAmount)
  if (!Number.isFinite(emiAmount) || emiAmount <= 0) {
    throw new Error('Payment amount must be greater than zero.')
  }

  const now = new Date().toISOString()
  const isSettled = payload.status === 'paid' || payload.status === 'partially-paid'
  const principalReduction = isSettled
    ? (payload.principalComponent !== undefined ? Number(payload.principalComponent) : emiAmount)
    : 0
  const interestAdded = isSettled && payload.interestComponent !== undefined
    ? Number(payload.interestComponent)
    : 0

  const nextOutstanding = Math.max(0, existing.currentOutstanding - principalReduction)
  const nextTotalPaid = isSettled ? existing.totalPaidAmount + emiAmount : existing.totalPaidAmount
  const nextTotalInterestPaid =
    (existing.totalInterestPaid ?? 0) + interestAdded
  const nextRemainingTenure =
    payload.status === 'paid'
      ? Math.max(0, existing.remainingTenureMonths - 1)
      : existing.remainingTenureMonths

  const payment: LoanPayment = {
    ...payload,
    id: generateId('pay'),
    loanId,
    emiAmount,
    lateFee: payload.lateFee !== undefined ? Number(payload.lateFee) : 0,
    outstandingAfterPayment:
      payload.outstandingAfterPayment !== undefined
        ? payload.outstandingAfterPayment
        : isSettled
          ? nextOutstanding
          : undefined,
    createdAt: now,
  }

  const nextPayments = [...existing.payments, payment].sort((a, b) =>
    a.paymentDate.localeCompare(b.paymentDate),
  )

  const updated: Loan = {
    ...existing,
    currentOutstanding: nextOutstanding,
    totalPaidAmount: nextTotalPaid,
    totalInterestPaid: nextTotalInterestPaid,
    remainingTenureMonths: nextRemainingTenure,
    status: nextOutstanding === 0 && existing.status === 'active' ? 'closed' : existing.status,
    payments: nextPayments,
    updatedAt: now,
  }

  return {
    records: records.map((item) => (item.id === loanId ? updated : item)),
    updated,
  }
}

export function updateLoanPayment(
  records: Loan[],
  loanId: string,
  paymentId: string,
  payload: UpdateLoanPaymentPayload,
): { records: Loan[]; updated: Loan | null } {
  const existing = records.find((item) => item.id === loanId)
  if (!existing) {
    return { records, updated: null }
  }

  const target = existing.payments.find((p) => p.id === paymentId)
  if (!target) {
    throw new Error('Payment record not found.')
  }

  const now = new Date().toISOString()
  const wasSettled = target.status === 'paid' || target.status === 'partially-paid'
  const nextStatus = payload.status ?? target.status
  const willBeSettled = nextStatus === 'paid' || nextStatus === 'partially-paid'

  const nextEmiAmount =
    payload.emiAmount !== undefined ? Number(payload.emiAmount) : target.emiAmount
  const prevPrincipal = target.principalComponent ?? target.emiAmount
  const nextPrincipal =
    payload.principalComponent !== undefined
      ? Number(payload.principalComponent)
      : (target.principalComponent ?? nextEmiAmount)

  let nextOutstanding = existing.currentOutstanding
  let nextTotalPaid = existing.totalPaidAmount
  let nextRemainingTenure = existing.remainingTenureMonths

  if (!wasSettled && willBeSettled) {
    nextOutstanding = Math.max(0, existing.currentOutstanding - nextPrincipal)
    nextTotalPaid = existing.totalPaidAmount + nextEmiAmount
    if (nextStatus === 'paid') {
      nextRemainingTenure = Math.max(0, existing.remainingTenureMonths - 1)
    }
  } else if (wasSettled && !willBeSettled) {
    nextOutstanding = existing.currentOutstanding + prevPrincipal
    nextTotalPaid = Math.max(0, existing.totalPaidAmount - target.emiAmount)
    if (target.status === 'paid') {
      nextRemainingTenure = existing.remainingTenureMonths + 1
    }
  }

  const updatedPayment: LoanPayment = {
    ...target,
    ...payload,
    id: target.id,
    loanId: target.loanId,
    emiAmount: nextEmiAmount,
    status: nextStatus,
    outstandingAfterPayment:
      payload.outstandingAfterPayment !== undefined
        ? payload.outstandingAfterPayment
        : willBeSettled
          ? (target.outstandingAfterPayment ?? nextOutstanding)
          : undefined,
    createdAt: target.createdAt,
  }

  const updated: Loan = {
    ...existing,
    currentOutstanding: nextOutstanding,
    totalPaidAmount: nextTotalPaid,
    remainingTenureMonths: nextRemainingTenure,
    payments: existing.payments.map((p) => (p.id === paymentId ? updatedPayment : p)),
    updatedAt: now,
  }

  return {
    records: records.map((item) => (item.id === loanId ? updated : item)),
    updated,
  }
}

export function registerCustomLoanType(
  records: Loan[],
  rawType: string,
  customTypesStore: string[] = [],
): LoanTypesResponse {
  const normalized = normalizeLoanType(rawType)
  const isPredefined = (PREDEFINED_LOAN_TYPES as readonly string[]).includes(normalized)
  const nextCustom = isPredefined ? customTypesStore : [...customTypesStore, normalized]
  return getLoanTypesSummary(records, nextCustom)
}
