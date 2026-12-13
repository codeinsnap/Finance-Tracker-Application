import seedExpenses from '../../mock/expenses.json'
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenseCategoriesSummary,
  listExpenses,
  registerCustomExpenseCategory,
  updateExpense,
} from '../../mock/expensesHandler.ts'
import type {
  CreateExpensePayload,
  Expense,
  ExpenseCategoriesResponse,
  ExpenseFilters,
  ExpenseListResponse,
  UpdateExpensePayload,
} from '../types/expense.ts'

const STORAGE_KEY = 'ledgerly-mock-expenses'
const CUSTOM_CATEGORIES_STORAGE_KEY = 'ledgerly-mock-expense-categories'

function readFallbackStore(): Expense[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as Expense[]
    }
  } catch {
    // Ignore storage read errors and fall back to fixture
  }
  return structuredClone(seedExpenses as Expense[])
}

function writeFallbackStore(records: Expense[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage write errors
  }
}

function readFallbackCustomCategories(): string[] {
  try {
    const saved = localStorage.getItem(CUSTOM_CATEGORIES_STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved) as string[]
    }
  } catch {
    // Ignore storage read errors
  }
  return []
}

function writeFallbackCustomCategories(categories: string[]) {
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_STORAGE_KEY, JSON.stringify(categories))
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

function buildQueryString(filters: ExpenseFilters): string {
  const params = new URLSearchParams()
  if (filters.category && filters.category !== 'ALL') params.set('category', filters.category)
  if (filters.paymentMode && filters.paymentMode !== 'ALL') {
    params.set('paymentMode', filters.paymentMode)
  }
  if (filters.recurring && filters.recurring !== 'ALL') {
    params.set('recurring', filters.recurring)
  }
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters.dateTo) params.set('dateTo', filters.dateTo)
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export async function getExpenses(
  filters: ExpenseFilters = {},
  signal?: AbortSignal,
): Promise<ExpenseListResponse> {
  const qs = buildQueryString(filters)
  return requestApi<ExpenseListResponse>(
    `/api/expenses${qs}`,
    { method: 'GET', signal },
    () => listExpenses(readFallbackStore(), filters, readFallbackCustomCategories()),
  )
}

export async function getExpense(id: string, signal?: AbortSignal): Promise<Expense> {
  return requestApi<Expense>(
    `/api/expenses/${encodeURIComponent(id)}`,
    { method: 'GET', signal },
    () => {
      const found = getExpenseById(readFallbackStore(), id)
      if (!found) {
        throw new Error('Expense not found')
      }
      return found
    },
  )
}

export async function getExpenseCategories(
  signal?: AbortSignal,
): Promise<ExpenseCategoriesResponse> {
  return requestApi<ExpenseCategoriesResponse>(
    '/api/expense-categories',
    { method: 'GET', signal },
    () => getExpenseCategoriesSummary(readFallbackStore(), readFallbackCustomCategories()),
  )
}

export async function createCustomExpenseCategory(
  categoryName: string,
  signal?: AbortSignal,
): Promise<ExpenseCategoriesResponse> {
  return requestApi<ExpenseCategoriesResponse>(
    '/api/expense-categories',
    { method: 'POST', body: JSON.stringify({ category: categoryName }), signal },
    () => {
      const result = registerCustomExpenseCategory(
        readFallbackStore(),
        categoryName,
        readFallbackCustomCategories(),
      )
      writeFallbackCustomCategories(result.custom)
      return result
    },
  )
}

export async function createNewExpense(
  payload: CreateExpensePayload,
  signal?: AbortSignal,
): Promise<Expense> {
  return requestApi<Expense>(
    '/api/expenses',
    { method: 'POST', body: JSON.stringify(payload), signal },
    () => {
      const result = createExpense(readFallbackStore(), payload, readFallbackCustomCategories())
      writeFallbackStore(result.records)
      writeFallbackCustomCategories(result.customCategories)
      return result.created
    },
  )
}

export async function updateExistingExpense(
  id: string,
  payload: UpdateExpensePayload,
  signal?: AbortSignal,
): Promise<Expense> {
  return requestApi<Expense>(
    `/api/expenses/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload), signal },
    () => {
      const result = updateExpense(readFallbackStore(), id, payload, readFallbackCustomCategories())
      if (!result.updated) {
        throw new Error('Expense not found')
      }
      writeFallbackStore(result.records)
      writeFallbackCustomCategories(result.customCategories)
      return result.updated
    },
  )
}

export async function deleteExistingExpense(id: string, signal?: AbortSignal): Promise<void> {
  await requestApi<{ deleted: boolean; id: string }>(
    `/api/expenses/${encodeURIComponent(id)}`,
    { method: 'DELETE', signal },
    () => {
      const result = deleteExpense(readFallbackStore(), id)
      if (!result.deleted) {
        throw new Error('Expense not found')
      }
      writeFallbackStore(result.records)
      return { deleted: true, id }
    },
  )
}
