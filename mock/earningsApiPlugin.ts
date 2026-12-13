import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import type {
  CreateEarningPayload,
  Earning,
  EarningFilters,
  EarningStatus,
  UpdateEarningPayload,
} from '../src/types/earning.ts'
import {
  createEarning,
  deleteEarning,
  getEarningById,
  getEarningTypesSummary,
  listEarnings,
  registerCustomEarningType,
  updateEarning,
} from './earningsHandler.ts'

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
  let records: Earning[] = JSON.parse(raw) as Earning[]
  let customTypes: string[] = getEarningTypesSummary(records).custom

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url ?? ''
    if (!rawUrl.startsWith('/api/earnings') && !rawUrl.startsWith('/api/earning-types')) {
      next()
      return
    }

    const url = new URL(rawUrl, 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = (req.method ?? 'GET').toUpperCase()

    try {
      if (pathname === '/api/earning-types') {
        if (method === 'GET') {
          sendJson(res, 200, getEarningTypesSummary(records, customTypes))
          return
        }
        if (method === 'POST') {
          const payload = await readJsonBody<{ type?: string }>(req)
          if (!payload.type?.trim()) {
            sendJson(res, 400, { message: 'Type name is required.' })
            return
          }
          const result = registerCustomEarningType(records, payload.type, customTypes)
          customTypes = result.custom
          sendJson(res, 201, result)
          return
        }
        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      if (pathname === '/api/earnings') {
        if (method === 'GET') {
          const filters: EarningFilters = {
            type: url.searchParams.get('type') ?? undefined,
            status: (url.searchParams.get('status') as EarningStatus | 'ALL' | null) ?? undefined,
            recurring:
              (url.searchParams.get('recurring') as 'ALL' | 'recurring' | 'one-time' | null) ??
              undefined,
            tag: url.searchParams.get('tag') ?? undefined,
            search: url.searchParams.get('search') ?? undefined,
            dateFrom: url.searchParams.get('dateFrom') ?? undefined,
            dateTo: url.searchParams.get('dateTo') ?? undefined,
          }
          sendJson(res, 200, listEarnings(records, filters, customTypes))
          return
        }

        if (method === 'POST') {
          const payload = await readJsonBody<CreateEarningPayload>(req)
          const result = createEarning(records, payload, customTypes)
          records = result.records
          customTypes = result.customTypes
          sendJson(res, 201, result.created)
          return
        }

        sendJson(res, 405, { message: 'Method not allowed' })
        return
      }

      const detailMatch = pathname.match(/^\/api\/earnings\/([^/]+)$/)
      if (detailMatch) {
        const id = decodeURIComponent(detailMatch[1])

        if (method === 'GET') {
          const item = getEarningById(records, id)
          if (!item) {
            sendJson(res, 404, { message: 'Earning not found' })
            return
          }
          sendJson(res, 200, item)
          return
        }

        if (method === 'PUT' || method === 'PATCH') {
          const payload = await readJsonBody<UpdateEarningPayload>(req)
          const result = updateEarning(records, id, payload, customTypes)
          if (!result.updated) {
            sendJson(res, 404, { message: 'Earning not found' })
            return
          }
          records = result.records
          customTypes = result.customTypes
          sendJson(res, 200, result.updated)
          return
        }

        if (method === 'DELETE') {
          const result = deleteEarning(records, id)
          if (!result.deleted) {
            sendJson(res, 404, { message: 'Earning not found' })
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
        message: error instanceof Error ? error.message : 'Unable to process earning request.',
      })
    }
  }
}

export function mockEarningsApiPlugin(): Plugin {
  const seedPath = path.resolve(process.cwd(), 'mock/earnings.json')
  const middleware = createMiddleware(seedPath)

  return {
    name: 'mock-earnings-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}
