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
import { apiClient } from './apiClient'

function buildParams(filters: LoanFilters): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.type && filters.type !== 'ALL') params.type = filters.type
  if (filters.status && filters.status !== 'ALL') params.status = filters.status
  if (filters.lender && filters.lender !== 'ALL') params.lender = filters.lender
  if (filters.outstandingMin !== undefined && Number.isFinite(filters.outstandingMin)) {
    params.outstandingMin = String(filters.outstandingMin)
  }
  if (filters.outstandingMax !== undefined && Number.isFinite(filters.outstandingMax)) {
    params.outstandingMax = String(filters.outstandingMax)
  }
  if (filters.search?.trim()) params.search = filters.search.trim()
  return params
}

export async function getLoans(
  filters: LoanFilters = {},
  signal?: AbortSignal,
): Promise<LoanListResponse> {
  const { data } = await apiClient.get<LoanListResponse>('/loans', {
    params: buildParams(filters),
    signal,
  })
  return data
}

export async function getLoan(id: string, signal?: AbortSignal): Promise<Loan> {
  const { data } = await apiClient.get<Loan>(`/loans/${encodeURIComponent(id)}`, { signal })
  return data
}

export async function getLoanTypes(signal?: AbortSignal): Promise<LoanTypesResponse> {
  const { data } = await apiClient.get<LoanTypesResponse>('/loan-types', { signal })
  return data
}

export async function createCustomLoanType(
  typeName: string,
  signal?: AbortSignal,
): Promise<LoanTypesResponse> {
  const { data } = await apiClient.post<LoanTypesResponse>(
    '/loan-types',
    { type: typeName },
    { signal },
  )
  return data
}

export async function createNewLoan(
  payload: CreateLoanPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  const { data } = await apiClient.post<Loan>('/loans', payload, { signal })
  return data
}

export async function updateExistingLoan(
  id: string,
  payload: UpdateLoanPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  const { data } = await apiClient.put<Loan>(`/loans/${encodeURIComponent(id)}`, payload, {
    signal,
  })
  return data
}

export async function deleteExistingLoan(id: string, signal?: AbortSignal): Promise<void> {
  await apiClient.delete(`/loans/${encodeURIComponent(id)}`, { signal })
}

export async function addPaymentToLoan(
  loanId: string,
  payload: CreateLoanPaymentPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  const { data } = await apiClient.post<Loan>(
    `/loans/${encodeURIComponent(loanId)}/payments`,
    payload,
    { signal },
  )
  return data
}

export async function updatePaymentOnLoan(
  loanId: string,
  paymentId: string,
  payload: UpdateLoanPaymentPayload,
  signal?: AbortSignal,
): Promise<Loan> {
  const { data } = await apiClient.put<Loan>(
    `/loans/${encodeURIComponent(loanId)}/payments/${encodeURIComponent(paymentId)}`,
    payload,
    { signal },
  )
  return data
}
