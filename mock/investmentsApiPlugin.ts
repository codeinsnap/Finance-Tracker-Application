import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import type {
  AddContributionPayload,
  CreateInvestmentPayload,
  Investment,
  InvestmentFilters,
  InvestmentStatus,
  InvestmentType,
  UpdateInvestmentPayload,
} from '../src/types/investment.ts'
import {
  addInvestmentContribution,
  createInvestment,
  deleteInvestment,
  getInvestmentById,
  listInvestments,
  updateInvestment,
} from './investmentsHandler.ts'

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
  let records: Investment[] = JSON.parse(raw) as Investment[]

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url ?? ''
    if (!rawUrl.startsWith('/api/investments')) {
      next()
      return
    }

    const url = new URL(rawUrl, 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = (req.method ?? 'GET').toUpperCase()

    try {
      if (pathname === '/api/investments') {
        if (method === 'GET') {
          const filters: InvestmentFilters = {
            type: (url.searchParams.get('type') as InvestmentType | 'ALL' | null) ?? undefined,
            status: (url.searchParams.get('status') as InvestmentStatus | 'ALL' | null) ?? undefined,
            search: url.searchParams.get('search') ?? undefined,
            startDateFrom: url.searchParams.get('startDateFrom') ?? undefined,
            startDateTo: url.searchParams.get('startDateTo') ?? undefined,
          }
          sendJson(res, 200, listInvestments(records, filters))
          return
        }

        if (method === 'POST') {
          const payload = await readJsonBody<CreateInvestmentPayload>(req)
          const result = createInvestment(records, payload)
          records = result.records
          sendJson(res, 201, result.created)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const contribMatch = pathname.match(/^\/api\/investments\/([^/]+)\/contributions$/)
      if (contribMatch) {
        const id = decodeURIComponent(contribMatch[1])
        if (method === 'POST') {
          const payload = await readJsonBody<AddContributionPayload>(req)
          const result = addInvestmentContribution(records, id, payload)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Investment not found' })
            return
          }
          records = result.records
          sendJson(res, 200, result.updated)
          return
        }
        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const detailMatch = pathname.match(/^\/api\/investments\/([^/]+)$/)
      if (detailMatch) {
        const id = decodeURIComponent(detailMatch[1])
        if (method === 'GET') {
          const item = getInvestmentById(records, id)
          if (!item) {
            sendJson(res, 404, { message: 'Investment not found' })
            return
          }
          sendJson(res, 200, item)
          return
        }

        if (method === 'PUT' || method === 'PATCH') {
          const payload = await readJsonBody<UpdateInvestmentPayload>(req)
          const result = updateInvestment(records, id, payload)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Investment not found' })
            return
          }
          records = result.records
          sendJson(res, 200, result.updated)
          return
        }

        if (method === 'DELETE') {
          const result = deleteInvestment(records, id)
          if (!result.deleted) {
            sendJson(res, 404, { message: 'Investment not found' })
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
        message: error instanceof Error ? error.message : 'Unable to process investment request.',
      })
    }
  }
}

export function mockInvestmentsApiPlugin(): Plugin {
  const seedPath = path.resolve(process.cwd(), 'mock/investments.json')
  const middleware = createMiddleware(seedPath)

  return {
    name: 'mock-investments-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}
