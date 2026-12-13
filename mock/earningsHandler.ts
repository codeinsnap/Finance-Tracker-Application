import {
  PREDEFINED_EARNING_TYPES,
  type CreateEarningPayload,
  type Earning,
  type EarningFilters,
  type EarningListResponse,
  type EarningSummary,
  type EarningTypeBreakdownItem,
  type EarningTypesResponse,
  type UpdateEarningPayload,
} from '../src/types/earning.ts'

export function normalizeEarningType(rawType: string): string {
  const cleaned = rawType
    .trim()
    .toUpperCase()
    .replaceAll(/[^A-Z0-9]+/g, '_')
    .replaceAll(/^_+|_+$/g, '')
  return cleaned || 'OTHER'
}

export function getEarningTypesSummary(
  records: Earning[],
  customTypesStore: string[] = [],
): EarningTypesResponse {
  const predefined = [...PREDEFINED_EARNING_TYPES]
  const predefinedSet = new Set<string>(predefined)
  const customSet = new Set<string>()

  for (const type of customTypesStore) {
    const normalized = normalizeEarningType(type)
    if (!predefinedSet.has(normalized)) {
      customSet.add(normalized)
    }
  }

  for (const record of records) {
    const normalized = normalizeEarningType(record.type)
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

export function calculateEarningSummary(items: Earning[]): EarningSummary {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  // Cancelled earnings are excluded from realized/pending financial totals
  const activeItems = items.filter((item) => item.status !== 'cancelled')
  const totalEarnings = activeItems.reduce((sum, item) => sum + item.amount, 0)

  const thisMonthEarnings = activeItems.reduce((sum, item) => {
    const parsed = new Date(item.date)
    if (
      !Number.isNaN(parsed.getTime()) &&
      parsed.getFullYear() === currentYear &&
      parsed.getMonth() === currentMonth
    ) {
      return sum + item.amount
    }
    return sum
  }, 0)

  const pendingItems = items.filter((item) => item.status === 'pending')
  const pendingAmount = pendingItems.reduce((sum, item) => sum + item.amount, 0)
  const receivedCount = items.filter((item) => item.status === 'received').length

  const typeTotals = new Map<string, { total: number; count: number }>()
  for (const item of activeItems) {
    const key = normalizeEarningType(item.type)
    const current = typeTotals.get(key) ?? { total: 0, count: 0 }
    typeTotals.set(key, {
      total: current.total + item.amount,
      count: current.count + 1,
    })
  }

  const absoluteSum = [...typeTotals.values()].reduce(
    (sum, entry) => sum + Math.max(0, entry.total),
    0,
  )

  const breakdownByType: EarningTypeBreakdownItem[] = [...typeTotals.entries()]
    .map(([type, stats]) => ({
      type,
      total: stats.total,
      count: stats.count,
      percentage: absoluteSum > 0 && stats.total > 0 ? (stats.total / absoluteSum) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)

  return {
    totalEarnings,
    thisMonthEarnings,
    pendingAmount,
    receivedCount,
    pendingCount: pendingItems.length,
    count: items.length,
    breakdownByType,
  }
}

function getSearchableText(earning: Earning): string {
  const parts: string[] = [
    earning.title,
    earning.type,
    earning.source ?? '',
    earning.notes ?? '',
    ...earning.tags,
  ]

  if (earning.details && typeof earning.details === 'object') {
    for (const value of Object.values(earning.details)) {
      if (typeof value === 'string' || typeof value === 'number') {
        parts.push(String(value))
      }
    }
  }

  return parts.join(' ').toLowerCase()
}

export function listEarnings(
  records: Earning[],
  filters: EarningFilters = {},
  customTypesStore: string[] = [],
): EarningListResponse {
  const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''
  const normalizedType =
    filters.type && filters.type !== 'ALL' ? normalizeEarningType(filters.type) : null
  const normalizedTag = filters.tag?.trim().toLowerCase() ?? ''

  const filtered = records.filter((item) => {
    if (normalizedType && normalizeEarningType(item.type) !== normalizedType) {
      return false
    }
    if (filters.status && filters.status !== 'ALL' && item.status !== filters.status) {
      return false
    }
    if (filters.recurring === 'recurring' && !item.isRecurring) {
      return false
    }
    if (filters.recurring === 'one-time' && item.isRecurring) {
      return false
    }
    if (
      normalizedTag &&
      normalizedTag !== 'all' &&
      !item.tags.some((tag) => tag.toLowerCase() === normalizedTag)
    ) {
      return false
    }
    if (filters.dateFrom && item.date < filters.dateFrom) {
      return false
    }
    if (filters.dateTo && item.date > filters.dateTo) {
      return false
    }
    if (normalizedSearch && !getSearchableText(item).includes(normalizedSearch)) {
      return false
    }
    return true
  })

  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date))

  const typesSummary = getEarningTypesSummary(records, customTypesStore)
  const tagSet = new Set<string>()
  for (const record of records) {
    for (const tag of record.tags) {
      if (tag.trim()) tagSet.add(tag.trim().toLowerCase())
    }
  }

  return {
    items: sorted,
    summary: calculateEarningSummary(sorted),
    availableTypes: typesSummary.all,
    availableTags: [...tagSet].sort((a, b) => a.localeCompare(b)),
  }
}

export function getEarningById(records: Earning[], id: string): Earning | null {
  return records.find((item) => item.id === id) ?? null
}

function generateId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function createEarning(
  records: Earning[],
  payload: CreateEarningPayload,
  customTypesStore: string[] = [],
): {
  records: Earning[]
  created: Earning
  customTypes: string[]
} {
  const now = new Date().toISOString()
  const normalizedType = normalizeEarningType(payload.type)
  const created: Earning = {
    ...payload,
    type: normalizedType,
    frequency: payload.isRecurring ? payload.frequency : 'one-time',
    tags: payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
    id: generateId(`earn-${normalizedType.toLowerCase().slice(0, 6)}`),
    createdAt: now,
    updatedAt: now,
  }

  const nextRecords = [created, ...records]
  const nextTypes = getEarningTypesSummary(nextRecords, customTypesStore).custom

  return {
    records: nextRecords,
    created,
    customTypes: nextTypes,
  }
}

export function updateEarning(
  records: Earning[],
  id: string,
  payload: UpdateEarningPayload,
  customTypesStore: string[] = [],
): {
  records: Earning[]
  updated: Earning | null
  customTypes: string[]
} {
  const existing = records.find((item) => item.id === id)
  if (!existing) {
    return { records, updated: null, customTypes: customTypesStore }
  }

  const now = new Date().toISOString()
  const nextType = payload.type ? normalizeEarningType(payload.type) : existing.type
  const nextIsRecurring = payload.isRecurring ?? existing.isRecurring

  const updated: Earning = {
    ...existing,
    ...payload,
    id: existing.id,
    type: nextType,
    isRecurring: nextIsRecurring,
    frequency: nextIsRecurring ? (payload.frequency ?? existing.frequency) : 'one-time',
    tags: payload.tags
      ? payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)
      : existing.tags,
    details: payload.details !== undefined ? payload.details : existing.details,
    createdAt: existing.createdAt,
    updatedAt: now,
  }

  const nextRecords = records.map((item) => (item.id === id ? updated : item))
  const nextTypes = getEarningTypesSummary(nextRecords, customTypesStore).custom

  return {
    records: nextRecords,
    updated,
    customTypes: nextTypes,
  }
}

export function deleteEarning(records: Earning[], id: string): {
  records: Earning[]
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

export function registerCustomEarningType(
  records: Earning[],
  rawType: string,
  customTypesStore: string[] = [],
): EarningTypesResponse {
  const normalized = normalizeEarningType(rawType)
  const isPredefined = (PREDEFINED_EARNING_TYPES as readonly string[]).includes(normalized)
  const nextCustom = isPredefined ? customTypesStore : [...customTypesStore, normalized]
  return getEarningTypesSummary(records, nextCustom)
}
