import type {
  AddContributionPayload,
  CreateInvestmentPayload,
  Investment,
  InvestmentFilters,
  InvestmentListResponse,
  UpdateInvestmentPayload,
} from '../types/investment.ts'
import { apiClient } from './apiClient'

function buildParams(filters: InvestmentFilters): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.type && filters.type !== 'ALL') params.type = filters.type
  if (filters.status && filters.status !== 'ALL') params.status = filters.status
  if (filters.search?.trim()) params.search = filters.search.trim()
  if (filters.startDateFrom) params.startDateFrom = filters.startDateFrom
  if (filters.startDateTo) params.startDateTo = filters.startDateTo
  return params
}

export async function getInvestments(
  filters: InvestmentFilters = {},
  signal?: AbortSignal,
): Promise<InvestmentListResponse> {
  const { data } = await apiClient.get<InvestmentListResponse>('/investments', {
    params: buildParams(filters),
    signal,
  })
  return data
}

export async function getInvestment(id: string, signal?: AbortSignal): Promise<Investment> {
  const { data } = await apiClient.get<Investment>(`/investments/${encodeURIComponent(id)}`, {
    signal,
  })
  return data
}

export async function createNewInvestment(
  payload: CreateInvestmentPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  const { data } = await apiClient.post<Investment>('/investments', payload, { signal })
  return data
}

export async function updateExistingInvestment(
  id: string,
  payload: UpdateInvestmentPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  const { data } = await apiClient.put<Investment>(
    `/investments/${encodeURIComponent(id)}`,
    payload,
    { signal },
  )
  return data
}

export async function deleteExistingInvestment(id: string, signal?: AbortSignal): Promise<void> {
  await apiClient.delete(`/investments/${encodeURIComponent(id)}`, { signal })
}

export async function addContribution(
  id: string,
  payload: AddContributionPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  const { data } = await apiClient.post<Investment>(
    `/investments/${encodeURIComponent(id)}/contributions`,
    payload,
    { signal },
  )
  return data
}

export async function refreshInvestmentPrices(
  payload: { force?: boolean; investmentId?: string } = { force: true },
  signal?: AbortSignal,
) {
  const { data } = await apiClient.post('/investments/refresh-prices', payload, { signal })
  return data
}
