import type {
  CreateEarningPayload,
  Earning,
  EarningFilters,
  EarningListResponse,
  EarningTypesResponse,
  UpdateEarningPayload,
} from '../types/earning.ts'
import { apiClient } from './apiClient'

function buildParams(filters: EarningFilters): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.type && filters.type !== 'ALL') params.type = filters.type
  if (filters.status && filters.status !== 'ALL') params.status = filters.status
  if (filters.recurring && filters.recurring !== 'ALL') params.recurring = filters.recurring
  if (filters.tag && filters.tag !== 'ALL') params.tag = filters.tag
  if (filters.search?.trim()) params.search = filters.search.trim()
  if (filters.dateFrom) params.dateFrom = filters.dateFrom
  if (filters.dateTo) params.dateTo = filters.dateTo
  return params
}

export async function getEarnings(
  filters: EarningFilters = {},
  signal?: AbortSignal,
): Promise<EarningListResponse> {
  const { data } = await apiClient.get<EarningListResponse>('/earnings', {
    params: buildParams(filters),
    signal,
  })
  return data
}

export async function getEarning(id: string, signal?: AbortSignal): Promise<Earning> {
  const { data } = await apiClient.get<Earning>(`/earnings/${encodeURIComponent(id)}`, {
    signal,
  })
  return data
}

export async function getEarningTypes(signal?: AbortSignal): Promise<EarningTypesResponse> {
  const { data } = await apiClient.get<EarningTypesResponse>('/earning-types', { signal })
  return data
}

export async function createCustomEarningType(
  typeName: string,
  signal?: AbortSignal,
): Promise<EarningTypesResponse> {
  const { data } = await apiClient.post<EarningTypesResponse>(
    '/earning-types',
    { type: typeName },
    { signal },
  )
  return data
}

export async function createNewEarning(
  payload: CreateEarningPayload,
  signal?: AbortSignal,
): Promise<Earning> {
  const { data } = await apiClient.post<Earning>('/earnings', payload, { signal })
  return data
}

export async function updateExistingEarning(
  id: string,
  payload: UpdateEarningPayload,
  signal?: AbortSignal,
): Promise<Earning> {
  const { data } = await apiClient.put<Earning>(
    `/earnings/${encodeURIComponent(id)}`,
    payload,
    { signal },
  )
  return data
}

export async function deleteExistingEarning(id: string, signal?: AbortSignal): Promise<void> {
  await apiClient.delete(`/earnings/${encodeURIComponent(id)}`, { signal })
}
