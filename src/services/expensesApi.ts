import type {
  CreateExpensePayload,
  Expense,
  ExpenseCategoriesResponse,
  ExpenseFilters,
  ExpenseListResponse,
  UpdateExpensePayload,
} from '../types/expense.ts'
import { apiClient } from './apiClient'

function buildParams(filters: ExpenseFilters): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.category && filters.category !== 'ALL') params.category = filters.category
  if (filters.paymentMode && filters.paymentMode !== 'ALL') {
    params.paymentMode = filters.paymentMode
  }
  if (filters.recurring && filters.recurring !== 'ALL') {
    params.recurring = filters.recurring
  }
  if (filters.dateFrom) params.dateFrom = filters.dateFrom
  if (filters.dateTo) params.dateTo = filters.dateTo
  if (filters.search?.trim()) params.search = filters.search.trim()
  return params
}

export async function getExpenses(
  filters: ExpenseFilters = {},
  signal?: AbortSignal,
): Promise<ExpenseListResponse> {
  const { data } = await apiClient.get<ExpenseListResponse>('/expenses', {
    params: buildParams(filters),
    signal,
  })
  return data
}

export async function getExpense(id: string, signal?: AbortSignal): Promise<Expense> {
  const { data } = await apiClient.get<Expense>(`/expenses/${encodeURIComponent(id)}`, {
    signal,
  })
  return data
}

export async function getExpenseCategories(
  signal?: AbortSignal,
): Promise<ExpenseCategoriesResponse> {
  const { data } = await apiClient.get<ExpenseCategoriesResponse>('/expense-categories', {
    signal,
  })
  return data
}

export async function createCustomExpenseCategory(
  categoryName: string,
  signal?: AbortSignal,
): Promise<ExpenseCategoriesResponse> {
  const { data } = await apiClient.post<ExpenseCategoriesResponse>(
    '/expense-categories',
    { category: categoryName },
    { signal },
  )
  return data
}

export async function createNewExpense(
  payload: CreateExpensePayload,
  signal?: AbortSignal,
): Promise<Expense> {
  const { data } = await apiClient.post<Expense>('/expenses', payload, { signal })
  return data
}

export async function updateExistingExpense(
  id: string,
  payload: UpdateExpensePayload,
  signal?: AbortSignal,
): Promise<Expense> {
  const { data } = await apiClient.put<Expense>(
    `/expenses/${encodeURIComponent(id)}`,
    payload,
    { signal },
  )
  return data
}

export async function deleteExistingExpense(id: string, signal?: AbortSignal): Promise<void> {
  await apiClient.delete(`/expenses/${encodeURIComponent(id)}`, { signal })
}
