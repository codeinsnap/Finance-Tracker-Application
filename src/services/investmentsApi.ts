import seedInvestments from '../../mock/investments.json'
import {
  addInvestmentContribution,
  createInvestment,
  deleteInvestment,
  getInvestmentById,
  listInvestments,
  updateInvestment,
} from '../../mock/investmentsHandler.ts'
import type {
  AddContributionPayload,
  CreateInvestmentPayload,
  Investment,
  InvestmentFilters,
  InvestmentListResponse,
  UpdateInvestmentPayload,
} from '../types/investment.ts'

const STORAGE_KEY = 'ledgerly-mock-investments'

function readFallbackStore(): Investment[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as Investment[]
    }
  } catch {
    // Ignore storage read errors and fall back to fixture
  }
  return structuredClone(seedInvestments as Investment[])
}

function writeFallbackStore(records: Investment[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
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

function buildQueryString(filters: InvestmentFilters): string {
  const params = new URLSearchParams()
  if (filters.type && filters.type !== 'ALL') params.set('type', filters.type)
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status)
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.startDateFrom) params.set('startDateFrom', filters.startDateFrom)
  if (filters.startDateTo) params.set('startDateTo', filters.startDateTo)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export async function getInvestments(
  filters: InvestmentFilters = {},
  signal?: AbortSignal,
): Promise<InvestmentListResponse> {
  const qs = buildQueryString(filters)
  return requestApi<InvestmentListResponse>(
    `/api/investments${qs}`,
    { method: 'GET', signal },
    () => listInvestments(readFallbackStore(), filters),
  )
}

export async function getInvestment(id: string, signal?: AbortSignal): Promise<Investment> {
  return requestApi<Investment>(
    `/api/investments/${encodeURIComponent(id)}`,
    { method: 'GET', signal },
    () => {
      const found = getInvestmentById(readFallbackStore(), id)
      if (!found) {
        throw new Error('Investment not found')
      }
      return found
    },
  )
}

export async function createNewInvestment(
  payload: CreateInvestmentPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  return requestApi<Investment>(
    '/api/investments',
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = createInvestment(readFallbackStore(), payload)
      writeFallbackStore(result.records)
      return result.created
    },
  )
}

export async function updateExistingInvestment(
  id: string,
  payload: UpdateInvestmentPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  return requestApi<Investment>(
    `/api/investments/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload), signal },
    () => {
      const result = updateInvestment(readFallbackStore(), id, payload)
      if (!result.updated) {
        throw new Error('Investment not found')
      }
      writeFallbackStore(result.records)
      return result.updated
    },
  )
}

export async function deleteExistingInvestment(id: string, signal?: AbortSignal): Promise<void> {
  await requestApi<{ deleted: boolean; id: string }>(
    `/api/investments/${encodeURIComponent(id)}`,
    { method: 'DELETE', signal },
    () => {
      const result = deleteInvestment(readFallbackStore(), id)
      if (!result.deleted) {
        throw new Error('Investment not found')
      }
      writeFallbackStore(result.records)
      return { deleted: true, id }
    },
  )
}

export async function addContribution(
  id: string,
  payload: AddContributionPayload,
  signal?: AbortSignal,
): Promise<Investment> {
  return requestApi<Investment>(
    `/api/investments/${encodeURIComponent(id)}/contributions`,
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = addInvestmentContribution(readFallbackStore(), id, payload)
      if (!result.updated) {
        throw new Error('Investment not found')
      }
      writeFallbackStore(result.records)
      return result.updated
    },
  )
}
