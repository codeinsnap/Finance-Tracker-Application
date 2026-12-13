import seedEarnings from '../../mock/earnings.json'
import {
  createEarning,
  deleteEarning,
  getEarningById,
  getEarningTypesSummary,
  listEarnings,
  registerCustomEarningType,
  updateEarning,
} from '../../mock/earningsHandler.ts'
import type {
  CreateEarningPayload,
  Earning,
  EarningFilters,
  EarningListResponse,
  EarningTypesResponse,
  UpdateEarningPayload,
} from '../types/earning.ts'

const STORAGE_KEY = 'ledgerly-mock-earnings'
const CUSTOM_TYPES_STORAGE_KEY = 'ledgerly-mock-earning-types'

function readFallbackStore(): Earning[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as Earning[]
    }
  } catch {
    // Ignore storage read errors and fall back to fixture
  }
  return structuredClone(seedEarnings as Earning[])
}

function writeFallbackStore(records: Earning[]) {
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

function buildQueryString(filters: EarningFilters): string {
  const params = new URLSearchParams()
  if (filters.type && filters.type !== 'ALL') params.set('type', filters.type)
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status)
  if (filters.recurring && filters.recurring !== 'ALL') params.set('recurring', filters.recurring)
  if (filters.tag && filters.tag !== 'ALL') params.set('tag', filters.tag)
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters.dateTo) params.set('dateTo', filters.dateTo)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export async function getEarnings(
  filters: EarningFilters = {},
  signal?: AbortSignal,
): Promise<EarningListResponse> {
  const qs = buildQueryString(filters)
  return requestApi<EarningListResponse>(
    `/api/earnings${qs}`,
    { method: 'GET', signal },
    () => listEarnings(readFallbackStore(), filters, readFallbackCustomTypes()),
  )
}

export async function getEarning(id: string, signal?: AbortSignal): Promise<Earning> {
  return requestApi<Earning>(
    `/api/earnings/${encodeURIComponent(id)}`,
    { method: 'GET', signal },
    () => {
      const found = getEarningById(readFallbackStore(), id)
      if (!found) {
        throw new Error('Earning not found')
      }
      return found
    },
  )
}

export async function getEarningTypes(signal?: AbortSignal): Promise<EarningTypesResponse> {
  return requestApi<EarningTypesResponse>(
    '/api/earning-types',
    { method: 'GET', signal },
    () => getEarningTypesSummary(readFallbackStore(), readFallbackCustomTypes()),
  )
}

export async function createCustomEarningType(
  typeName: string,
  signal?: AbortSignal,
): Promise<EarningTypesResponse> {
  return requestApi<EarningTypesResponse>(
    '/api/earning-types',
    { method: 'POST', body: JSON.stringify({ type: typeName }), signal },
    () => {
      const result = registerCustomEarningType(
        readFallbackStore(),
        typeName,
        readFallbackCustomTypes(),
      )
      writeFallbackCustomTypes(result.custom)
      return result
    },
  )
}

export async function createNewEarning(
  payload: CreateEarningPayload,
  signal?: AbortSignal,
): Promise<Earning> {
  return requestApi<Earning>(
    '/api/earnings',
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = createEarning(readFallbackStore(), payload, readFallbackCustomTypes())
      writeFallbackStore(result.records)
      writeFallbackCustomTypes(result.customTypes)
      return result.created
    },
  )
}

export async function updateExistingEarning(
  id: string,
  payload: UpdateEarningPayload,
  signal?: AbortSignal,
): Promise<Earning> {
  return requestApi<Earning>(
    `/api/earnings/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload), signal },
    () => {
      const result = updateEarning(readFallbackStore(), id, payload, readFallbackCustomTypes())
      if (!result.updated) {
        throw new Error('Earning not found')
      }
      writeFallbackStore(result.records)
      writeFallbackCustomTypes(result.customTypes)
      return result.updated
    },
  )
}

export async function deleteExistingEarning(id: string, signal?: AbortSignal): Promise<void> {
  await requestApi<{ deleted: boolean; id: string }>(
    `/api/earnings/${encodeURIComponent(id)}`,
    { method: 'DELETE', signal },
    () => {
      const result = deleteEarning(readFallbackStore(), id)
      if (!result.deleted) {
        throw new Error('Earning not found')
      }
      writeFallbackStore(result.records)
      return { deleted: true, id }
    },
  )
}
