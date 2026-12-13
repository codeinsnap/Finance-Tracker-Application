import seedLoans from '../../mock/loans.json'
import {
  addLoanPayment,
  createLoan,
  deleteLoan,
  getLoanById,
  getLoanTypesSummary,
  listLoans,
  registerCustomLoanType,
  updateLoan,
  updateLoanPayment,
} from '../../mock/loansHandler.ts'
import type {
  CreateLoanPayload,
  CreateLoanPaymentPayload,
  Loan,
  LoanFilters,
  LoanListResponse,
  LoanTypesResponse,
  UpdateLoanPayload,
  UpdateLoanPaymentPayload,
} from '../types/loan.ts'

const STORAGE_KEY = 'ledgerly-mock-loans'
const CUSTOM_TYPES_STORAGE_KEY = 'ledgerly-mock-loan-types'

function readFallbackStore(): Loan[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as Loan[]
    }
  } catch {
    // Ignore storage read errors and fall back to fixture
  }
  return structuredClone(seedLoans as Loan[])
}

function writeFallbackStore(records: Loan[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage write errors
  }
}

function readFallbackCustomTypes(): string[] {
  try {
    const saved = localStorage.getItem(CUSTOM_TYPES_STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as string[]
    }
  } catch {
    // Ignore storage read errors
  }
  return []
}

function writeFallbackCustomTypes(types: string[]) {
  try {
    localStorage.setItem(CUSTOM_TYPES_STORAGE_KEY, JSON.stringify(types))
  } catch {
    // Ignore storage write errors
  }
}

async function requestApi<T>(
  input: string,
  init: RequestInit,
  fallback: () => T,
): Promise<T> {
  try {
    const response = await fetch(input, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
      },
    })

    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return fallback()
    }

    const data = (await response.json()) as T & { message?: string }
    if (!response.ok) {
      throw new Error(data.message ?? `Request failed with status ${response.status}`)
    }
    return data
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    if (error instanceof TypeError) {
      return fallback()
    }
    throw error
  }
}

function buildQueryString(filters: LoanFilters): string {
  const params = new URLSearchParams()
  if (filters.type && filters.type !== 'ALL') params.set('type', filters.type)
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status)
  if (filters.lender && filters.lender !== 'ALL') params.set('lender', filters.lender)
  if (filters.outstandingMin !== undefined && Number.isFinite(filters.outstandingMin)) {
    params.set('outstandingMin', String(filters.outstandingMin))
  }
  if (filters.outstandingMax !== undefined && Number.isFinite(filters.outstandingMax)) {
    params.set('outstandingMax', String(filters.outstandingMax))
  }
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export async function getLoans(
  filters: LoanFilters = {},
  signal?: AbortSignal,
): Promise<LoanListResponse> {
  const qs = buildQueryString(filters)
  return requestApi<LoanListResponse>(
    `/api/loans${qs}`,
    { method: 'GET', signal },
    () => listLoans(readFallbackStore(), filters, readFallbackCustomTypes()),
  )
}

export async function getLoan(id: string, signal?: AbortSignal): Promise<Loan> {
  return requestApi<Loan>(
    `/api/loans/${encodeURIComponent(id)}`,
    { method: 'GET', signal },
    () => {
      const found = getLoanById(readFallbackStore(), id)
      if (!found) {
        throw new Error('Loan not found')
      }
      return found
    },
  )
}

export async function getLoanTypes(signal?: AbortSignal): Promise<LoanTypesResponse> {
  return requestApi<LoanTypesResponse>(
    '/api/loan-types',
    { method: 'GET', signal },
    () => getLoanTypesSummary(readFallbackStore(), readFallbackCustomTypes()),
  )
}

export async function createCustomLoanType(
  typeName: string,
  signal?: AbortSignal,
): Promise<LoanTypesResponse> {
  return requestApi<LoanTypesResponse>(
    '/api/loan-types',
    { method: 'POST', body: JSON.stringify({ type: typeName }), signal },
    () => {
      const result = registerCustomLoanType(
        readFallbackStore(),
        typeName,
        readFallbackCustomTypes(),
      )
      writeFallbackCustomTypes(result.custom)
      return result
    },
  )
}

export async function createNewLoan(
  payload: CreateLoanPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  return requestApi<Loan>(
    '/api/loans',
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = createLoan(readFallbackStore(), payload, readFallbackCustomTypes())
      writeFallbackStore(result.records)
      writeFallbackCustomTypes(result.customTypes)
      return result.created
    },
  )
}

export async function updateExistingLoan(
  id: string,
  payload: UpdateLoanPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  return requestApi<Loan>(
    `/api/loans/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload), signal },
    () => {
      const result = updateLoan(readFallbackStore(), id, payload, readFallbackCustomTypes())
      if (!result.updated) {
        throw new Error('Loan not found')
      }
      writeFallbackStore(result.records)
      writeFallbackCustomTypes(result.customTypes)
      return result.updated
    },
  )
}

export async function deleteExistingLoan(id: string, signal?: AbortSignal): Promise<void> {
  await requestApi<{ deleted: boolean; id: string }>(
    `/api/loans/${encodeURIComponent(id)}`,
    { method: 'DELETE', signal },
    () => {
      const result = deleteLoan(readFallbackStore(), id)
      if (!result.deleted) {
        throw new Error('Loan not found')
      }
      writeFallbackStore(result.records)
      return { deleted: true, id }
    },
  )
}

export async function addPaymentToLoan(
  loanId: string,
  payload: CreateLoanPaymentPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  return requestApi<Loan>(
    `/api/loans/${encodeURIComponent(loanId)}/payments`,
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = addLoanPayment(readFallbackStore(), loanId, payload)
      if (!result.updated) {
        throw new Error('Loan not found')
      }
      writeFallbackStore(result.records)
      return result.updated
    },
  )
}

export async function updatePaymentOnLoan(
  loanId: string,
  paymentId: string,
  payload: UpdateLoanPaymentPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  return requestApi<Loan>(
    `/api/loans/${encodeURIComponent(loanId)}/payments/${encodeURIComponent(paymentId)}`,
    { method: 'PUT', body: JSON.stringify(payload), signal },
    () => {
      const result = updateLoanPayment(readFallbackStore(), loanId, paymentId, payload)
      if (!result.updated) {
        throw new Error('Loan not found')
      }
      writeFallbackStore(result.records)
      return result.updated
    },
  )
}
