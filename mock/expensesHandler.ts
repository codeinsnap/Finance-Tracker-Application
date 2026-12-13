import {
  PREDEFINED_EXPENSE_CATEGORIES,
  type CreateExpensePayload,
  type Expense,
  type ExpenseCategoriesResponse,
  type ExpenseFilters,
  type ExpenseListResponse,
  type ExpenseMonthGroup,
  type ExpenseSummary,
  type UpdateExpensePayload,
} from '../src/types/expense.ts'

export function normalizeExpenseCategory(rawCategory: string): string {
  const cleaned = rawCategory
    .trim()
    .toUpperCase()
    .replaceAll(/[^A-Z0-9]+/g, '_')
    .replaceAll(/^_+|_+$/g, '')
  return cleaned || 'MISCELLANEOUS'
}

export function getExpenseCategoriesSummary(
  records: Expense[],
  customCategoriesStore: string[] = [],
): ExpenseCategoriesResponse {
  const predefined = [...PREDEFINED_EXPENSE_CATEGORIES]
  const predefinedSet = new Set<string>(predefined)
  const customSet = new Set<string>()

  for (const cat of customCategoriesStore) {
    const normalized = normalizeExpenseCategory(cat)
    if (!predefinedSet.has(normalized)) {
      customSet.add(normalized)
    }
  }

  for (const record of records) {
    const normalized = normalizeExpenseCategory(record.category)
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

export function formatMonthKeyLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return monthKey
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)))
}

export function groupExpensesByMonth(items: Expense[]): ExpenseMonthGroup[] {
  const map = new Map<string, Expense[]>()

  for (const item of items) {
    const monthKey = item.date.slice(0, 7)
    const bucket = map.get(monthKey)
    if (bucket) {
      bucket.push(item)
    } else {
      map.set(monthKey, [item])
    }
  }

  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([monthKey, monthItems]) => {
      const sortedItems = [...monthItems].sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date)
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt)
      })
      const totalAmount = sortedItems.reduce((sum, entry) => sum + entry.amount, 0)
      return {
        monthKey,
        label: formatMonthKeyLabel(monthKey),
        totalAmount,
        count: sortedItems.length,
        items: sortedItems,
      }
    })
}

function getCurrentAndLastMonthKeys(): { thisMonthKey: string; lastMonthKey: string } {
  const now = new Date()
  const thisYear = now.getFullYear()
  const thisMonth = now.getMonth() + 1

  const prevMonth = thisMonth === 1 ? 12 : thisMonth - 1
  const prevYear = thisMonth === 1 ? thisYear - 1 : thisYear

  return {
    thisMonthKey: `${thisYear}-${String(thisMonth).padStart(2, '0')}`,
    lastMonthKey: `${prevYear}-${String(prevMonth).padStart(2, '0')}`,
  }
}

export function calculateExpenseSummary(
  items: Expense[],
  months: ExpenseMonthGroup[],
): ExpenseSummary {
  const { thisMonthKey, lastMonthKey } = getCurrentAndLastMonthKeys()

  const thisMonthGroup = months.find((m) => m.monthKey === thisMonthKey)
  const lastMonthGroup = months.find((m) => m.monthKey === lastMonthKey)

  const thisMonthTotal = thisMonthGroup?.totalAmount ?? 0
  const lastMonthTotal = lastMonthGroup?.totalAmount ?? 0
  const totalFilteredAmount = items.reduce((sum, item) => sum + item.amount, 0)
  const averageMonthlyExpense = months.length > 0 ? totalFilteredAmount / months.length : 0

  let highestCategory: ExpenseSummary['highestCategory'] = null
  const currentMonthItems = thisMonthGroup?.items ?? []
  if (currentMonthItems.length > 0 && thisMonthTotal > 0) {
    const categoryTotals = new Map<string, number>()
    for (const entry of currentMonthItems) {
      const key = normalizeExpenseCategory(entry.category)
      categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + entry.amount)
    }

    let topCat = ''
    let topAmt = -1
    for (const [cat, amt] of categoryTotals.entries()) {
      if (amt > topAmt) {
        topCat = cat
        topAmt = amt
      }
    }

    if (topCat) {
      highestCategory = {
        category: topCat,
        amount: topAmt,
        percentage: (topAmt / thisMonthTotal) * 100,
      }
    }
  }

  return {
    thisMonthTotal,
    lastMonthTotal,
    averageMonthlyExpense,
    highestCategory,
    totalFilteredAmount,
    totalCount: items.length,
    monthCount: months.length,
  }
}

function getSearchableText(expense: Expense): string {
  return [
    expense.title,
    expense.merchant ?? '',
    expense.category,
    expense.subcategory ?? '',
    expense.paymentMode,
    expense.notes ?? '',
    ...expense.tags,
  ]
    .join(' ')
    .toLowerCase()
}

export function listExpenses(
  records: Expense[],
  filters: ExpenseFilters = {},
  customCategoriesStore: string[] = [],
): ExpenseListResponse {
  const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''
  const normalizedCategory =
    filters.category && filters.category !== 'ALL'
      ? normalizeExpenseCategory(filters.category)
      : null

  const filtered = records.filter((item) => {
    if (normalizedCategory && normalizeExpenseCategory(item.category) !== normalizedCategory) {
      return false
    }
    if (filters.paymentMode && filters.paymentMode !== 'ALL' && item.paymentMode !== filters.paymentMode) {
      return false
    }
    if (filters.recurring === 'recurring' && !item.isRecurring) {
      return false
    }
    if (filters.recurring === 'one-time' && item.isRecurring) {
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
  const months = groupExpensesByMonth(sorted)
  const summary = calculateExpenseSummary(sorted, months)
  const categories = getExpenseCategoriesSummary(records, customCategoriesStore)

  return {
    items: sorted,
    months,
    summary,
    availableCategories: categories.all,
  }
}

export function getExpenseById(records: Expense[], id: string): Expense | null {
  return records.find((item) => item.id === id) ?? null
}

function generateId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function createExpense(
  records: Expense[],
  payload: CreateExpensePayload,
  customCategoriesStore: string[] = [],
): {
  records: Expense[]
  created: Expense
  customCategories: string[]
} {
  const now = new Date().toISOString()
  const normalizedCategory = normalizeExpenseCategory(payload.category)
  const created: Expense = {
    ...payload,
    id: generateId(`exp-${normalizedCategory.toLowerCase().slice(0, 5)}`),
    category: normalizedCategory,
    frequency: payload.isRecurring ? payload.frequency : 'one-time',
    tags: payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
    createdAt: now,
    updatedAt: now,
  }

  const nextRecords = [created, ...records]
  const nextCustom = getExpenseCategoriesSummary(nextRecords, customCategoriesStore).custom

  return {
    records: nextRecords,
    created,
    customCategories: nextCustom,
  }
}

export function updateExpense(
  records: Expense[],
  id: string,
  payload: UpdateExpensePayload,
  customCategoriesStore: string[] = [],
): {
  records: Expense[]
  updated: Expense | null
  customCategories: string[]
} {
  const existing = records.find((item) => item.id === id)
  if (!existing) {
    return { records, updated: null, customCategories: customCategoriesStore }
  }

  const now = new Date().toISOString()
  const nextCategory = payload.category
    ? normalizeExpenseCategory(payload.category)
    : existing.category
  const nextIsRecurring = payload.isRecurring ?? existing.isRecurring

  const updated: Expense = {
    ...existing,
    ...payload,
    id: existing.id,
    category: nextCategory,
    isRecurring: nextIsRecurring,
    frequency: nextIsRecurring ? (payload.frequency ?? existing.frequency) : 'one-time',
    tags: payload.tags
      ? payload.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)
      : existing.tags,
    createdAt: existing.createdAt,
    updatedAt: now,
  }

  const nextRecords = records.map((item) => (item.id === id ? updated : item))
  const nextCustom = getExpenseCategoriesSummary(nextRecords, customCategoriesStore).custom

  return {
    records: nextRecords,
    updated,
    customCategories: nextCustom,
  }
}

export function deleteExpense(records: Expense[], id: string): {
  records: Expense[]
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

export function registerCustomExpenseCategory(
  records: Expense[],
  rawCategory: string,
  customCategoriesStore: string[] = [],
): ExpenseCategoriesResponse {
  const normalized = normalizeExpenseCategory(rawCategory)
  const isPredefined = (PREDEFINED_EXPENSE_CATEGORIES as readonly string[]).includes(normalized)
  const nextCustom = isPredefined ? customCategoriesStore : [...customCategoriesStore, normalized]
  return getExpenseCategoriesSummary(records, nextCustom)
}
