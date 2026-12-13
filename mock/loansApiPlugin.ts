import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import type {
  CreateLoanPayload,
  CreateLoanPaymentPayload,
  Loan,
  LoanFilters,
  LoanStatus,
  UpdateLoanPayload,
  UpdateLoanPaymentPayload,
} from '../src/types/loan.ts'
import {
  addLoanPayment,
  createLoan,
  deleteLoan,
  getLoanById,
  getLoanTypesSummary,
  listLoans,
  registerCustomLoanType,
  updateLoan,
  updateLoanPayment,
} from './loansHandler.ts'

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
  let records: Loan[] = JSON.parse(raw) as Loan[]
  let customTypes: string[] = getLoanTypesSummary(records).custom

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url ?? ''
    if (!rawUrl.startsWith('/api/loans') && !rawUrl.startsWith('/api/loan-types')) {
      next()
      return
    }

    const url = new URL(rawUrl, 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = (req.method ?? 'GET').toUpperCase()

    try {
      if (pathname === '/api/loan-types') {
        if (method === 'GET') {
          sendJson(res, 200, getLoanTypesSummary(records, customTypes))
          return
        }
        if (method === 'POST') {
          const payload = await readJsonBody<{ type?: string }>(req)
          if (!payload.type?.trim()) {
            sendJson(res, 400, { message: 'Type name is required.' })
            return
          }
          const result = registerCustomLoanType(records, payload.type, customTypes)
          customTypes = result.custom
          sendJson(res, 201, result)
          return
        }
        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      if (pathname === '/api/loans') {
        if (method === 'GET') {
          const minParam = url.searchParams.get('outstandingMin')
          const maxParam = url.searchParams.get('outstandingMax')
          const filters: LoanFilters = {
            type: url.searchParams.get('type') ?? undefined,
            status: (url.searchParams.get('status') as LoanStatus | 'ALL' | null) ?? undefined,
            lender: url.searchParams.get('lender') ?? undefined,
            outstandingMin: minParam ? Number(minParam) : undefined,
            outstandingMax: maxParam ? Number(maxParam) : undefined,
            search: url.searchParams.get('search') ?? undefined,
          }
          sendJson(res, 200, listLoans(records, filters, customTypes))
          return
        }

        if (method === 'POST') {
          const payload = await readJsonBody<CreateLoanPayload>(req)
          const result = createLoan(records, payload, customTypes)
          records = result.records
          customTypes = result.customTypes
          sendJson(res, 201, result.created)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const paymentDetailMatch = pathname.match(/^\/api\/loans\/([^/]+)\/payments\/([^/]+)$/)
      if (paymentDetailMatch) {
        const loanId = decodeURIComponent(paymentDetailMatch[1])
        const paymentId = decodeURIComponent(paymentDetailMatch[2])

        if (method === 'PUT' || method === 'PATCH') {
          const payload = await readJsonBody<UpdateLoanPaymentPayload>(req)
          const result = updateLoanPayment(records, loanId, paymentId, payload)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Loan not found' })
            return
          }
          records = result.records
          sendJson(res, 200, result.updated)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const paymentsMatch = pathname.match(/^\/api\/loans\/([^/]+)\/payments$/)
      if (paymentsMatch) {
        const loanId = decodeURIComponent(paymentsMatch[1])
        if (method === 'POST') {
          const payload = await readJsonBody<CreateLoanPaymentPayload>(req)
          const result = addLoanPayment(records, loanId, payload)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Loan not found' })
            return
          }
          records = result.records
          sendJson(res, 201, result.updated)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const detailMatch = pathname.match(/^\/api\/loans\/([^/]+)$/)
      if (detailMatch) {
        const id = decodeURIComponent(detailMatch[1])

        if (method === 'GET') {
          const item = getLoanById(records, id)
          if (!item) {
            sendJson(res, 404, { message: 'Loan not found' })
            return
          }
          sendJson(res, 200, item)
          return
        }

        if (method === 'PUT' || method === 'PATCH') {
          const payload = await readJsonBody<UpdateLoanPayload>(req)
          const result = updateLoan(records, id, payload, customTypes)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Loan not found' })
            return
          }
          records = result.records
          customTypes = result.customTypes
          sendJson(res, 200, result.updated)
          return
        }

        if (method === 'DELETE') {
          const result = deleteLoan(records, id)
          if (!result.deleted) {
            sendJson(res, 404, { message: 'Loan not found' })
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
        message: error instanceof Error ? error.message : 'Unable to process loan request.',
      })
    }
  }
}

export function mockLoansApiPlugin(): Plugin {
  const seedPath = path.resolve(process.cwd(), 'mock/loans.json')
  const middleware = createMiddleware(seedPath)

  return {
    name: 'mock-loans-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}
