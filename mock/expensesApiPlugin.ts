import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import type {
  CreateExpensePayload,
  Expense,
  ExpenseFilters,
  ExpensePaymentMode,
  UpdateExpensePayload,
} from '../src/types/expense.ts'
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenseCategoriesSummary,
  listExpenses,
  registerCustomExpenseCategory,
  updateExpense,
} from './expensesHandler.ts'

function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim()
      if (!raw) {
        resolve({} as T)
        return
      }
      try {
        resolve(JSON.parse(raw) as T)
      } catch {
        reject(new Error('Invalid JSON payload.'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function createMiddleware(seedPath: string) {
  const raw = fs.readFileSync(seedPath, 'utf-8')
  let records: Expense[] = JSON.parse(raw) as Expense[]
  let customCategories: string[] = getExpenseCategoriesSummary(records).custom

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url ?? ''
    if (!rawUrl.startsWith('/api/expenses') && !rawUrl.startsWith('/api/expense-categories')) {
      next()
      return
    }

    const url = new URL(rawUrl, 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = (req.method ?? 'GET').toUpperCase()

    try {
      if (pathname === '/api/expense-categories') {
        if (method === 'GET') {
          sendJson(res, 200, getExpenseCategoriesSummary(records, customCategories))
          return
        }
        if (method === 'POST') {
          const payload = await readJsonBody<{ category?: string }>(req)
          if (!payload.category?.trim()) {
            sendJson(res, 400, { message: 'Category name is required.' })
            return
          }
          const result = registerCustomExpenseCategory(records, payload.category, customCategories)
          customCategories = result.custom
          sendJson(res, 201, result)
          return
        }
        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      if (pathname === '/api/expenses') {
        if (method === 'GET') {
          const filters: ExpenseFilters = {
            category: url.searchParams.get('category') ?? undefined,
            paymentMode:
              (url.searchParams.get('paymentMode') as ExpensePaymentMode | 'ALL' | null) ??
              undefined,
            recurring:
              (url.searchParams.get('recurring') as 'ALL' | 'recurring' | 'one-time' | null) ??
              undefined,
            dateFrom: url.searchParams.get('dateFrom') ?? undefined,
            dateTo: url.searchParams.get('dateTo') ?? undefined,
            search: url.searchParams.get('search') ?? undefined,
          }
          sendJson(res, 200, listExpenses(records, filters, customCategories))
          return
        }

        if (method === 'POST') {
          const payload = await readJsonBody<CreateExpensePayload>(req)
          const result = createExpense(records, payload, customCategories)
          records = result.records
          customCategories = result.customCategories
          sendJson(res, 201, result.created)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const detailMatch = pathname.match(/^\/api\/expenses\/([^/]+)$/)
      if (detailMatch) {
        const id = decodeURIComponent(detailMatch[1])

        if (method === 'GET') {
          const item = getExpenseById(records, id)
          if (!item) {
            sendJson(res, 404, { message: 'Expense not found' })
            return
          }
          sendJson(res, 200, item)
          return
        }

        if (method === 'PUT' || method === 'PATCH') {
          const payload = await readJsonBody<UpdateExpensePayload>(req)
          const result = updateExpense(records, id, payload, customCategories)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Expense not found' })
            return
          }
          records = result.records
          customCategories = result.customCategories
          sendJson(res, 200, result.updated)
          return
        }

        if (method === 'DELETE') {
          const result = deleteExpense(records, id)
          if (!result.deleted) {
            sendJson(res, 404, { message: 'Expense not found' })
            return
          }
          records = result.records
          sendJson(res, 200, { deleted: true, id })
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      sendJson(res, 404, { message: 'Route not found' })
    } catch (error) {
      sendJson(res, 400, {
        message: error instanceof Error ? error.message : 'Unable to process expense request.',
      })
    }
  }
}

export function mockExpensesApiPlugin(): Plugin {
  const seedPath = path.resolve(process.cwd(), 'mock/expenses.json')
  const middleware = createMiddleware(seedPath)

  return {
    name: 'mock-expenses-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}
