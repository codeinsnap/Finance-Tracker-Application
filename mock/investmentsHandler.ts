import type {
  AddContributionPayload,
  CreateInvestmentPayload,
  Investment,
  InvestmentFilters,
  InvestmentListResponse,
  InvestmentSummary,
  UpdateInvestmentPayload,
} from '../src/types/investment.ts'

export function calculateSummary(items: Investment[]): InvestmentSummary {
  const totalInvested = items.reduce((sum, item) => sum + item.investedAmount, 0)
  const totalCurrentValue = items.reduce((sum, item) => sum + item.currentValue, 0)
  const totalReturns = totalCurrentValue - totalInvested
  const returnPercentage = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0

  return {
    totalInvested,
    totalCurrentValue,
    totalReturns,
    returnPercentage,
    count: items.length,
  }
}

function getSearchableText(investment: Investment): string {
  const baseParts = [investment.name, investment.notes ?? '', investment.type, investment.status]

  switch (investment.type) {
    case 'FD':
      return [...baseParts, investment.details.bankName, investment.details.interestPayout].join(' ').toLowerCase()
    case 'STOCK':
      return [...baseParts, investment.details.symbol, investment.details.exchange, investment.details.sector ?? '']
        .join(' ')
        .toLowerCase()
    case 'MF':
      return [
        ...baseParts,
        investment.details.schemeName,
        investment.details.fundHouse,
        investment.details.folioNumber,
        investment.details.category,
      ]
        .join(' ')
        .toLowerCase()
    case 'PPF':
      return [...baseParts, investment.details.accountNumber].join(' ').toLowerCase()
    case 'NPS':
      return [...baseParts, investment.details.pran, investment.details.fundManager, investment.details.tier]
        .join(' ')
        .toLowerCase()
  }
}

export function listInvestments(records: Investment[], filters: InvestmentFilters = {}): InvestmentListResponse {
  const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''

  const filtered = records.filter((item) => {
    if (filters.type && filters.type !== 'ALL' && item.type !== filters.type) {
      return false
    }
    if (filters.status && filters.status !== 'ALL' && item.status !== filters.status) {
      return false
    }
    if (filters.startDateFrom && item.startDate < filters.startDateFrom) {
      return false
    }
    if (filters.startDateTo && item.startDate > filters.startDateTo) {
      return false
    }
    if (normalizedSearch && !getSearchableText(item).includes(normalizedSearch)) {
      return false
    }
    return true
  })

  const sorted = [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return {
    items: sorted,
    summary: calculateSummary(sorted),
  }
}

export function getInvestmentById(records: Investment[], id: string): Investment | null {
  return records.find((item) => item.id === id) ?? null
}

function generateId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function createInvestment(records: Investment[], payload: CreateInvestmentPayload): {
  records: Investment[]
  created: Investment
} {
  const now = new Date().toISOString()
  const created = {
    ...payload,
    id: generateId(`inv-${payload.type.toLowerCase()}`),
    createdAt: now,
    updatedAt: now,
  } as Investment

  return {
    records: [created, ...records],
    created,
  }
}

export function updateInvestment(
  records: Investment[],
  id: string,
  payload: UpdateInvestmentPayload,
): { records: Investment[]; updated: Investment | null } {
  const existing = records.find((item) => item.id === id)
  if (!existing) {
    return { records, updated: null }
  }

  const now = new Date().toISOString()
  const updated = {
    ...existing,
    ...payload,
    id: existing.id,
    type: existing.type,
    createdAt: existing.createdAt,
    updatedAt: now,
    details: payload.details ? { ...existing.details, ...payload.details } : existing.details,
  } as Investment

  return {
    records: records.map((item) => (item.id === id ? updated : item)),
    updated,
  }
}

export function deleteInvestment(records: Investment[], id: string): {
  records: Investment[]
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

export function addInvestmentContribution(
  records: Investment[],
  id: string,
  payload: AddContributionPayload,
): { records: Investment[]; updated: Investment | null } {
  const existing = records.find((item) => item.id === id)
  if (!existing) {
    return { records, updated: null }
  }

  const amount = Number(payload.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Contribution amount must be greater than zero.')
  }

  const now = new Date().toISOString()
  const contribution = {
    id: generateId('contrib'),
    date: payload.date,
    amount,
    note: payload.note?.trim() || undefined,
  }

  const nextContributions = [...(existing.contributions ?? []), contribution].sort((a, b) =>
    a.date.localeCompare(b.date),
  )

  let nextDetails = existing.details
  if (existing.type === 'PPF') {
    nextDetails = {
      ...existing.details,
      currentBalance: existing.details.currentBalance + amount,
      financialYearContribution: existing.details.financialYearContribution + amount,
    }
  } else if (existing.type === 'NPS') {
    nextDetails = {
      ...existing.details,
      currentCorpus: existing.details.currentCorpus + amount,
      contributionAmount: amount,
    }
  } else if (existing.type === 'MF' && existing.details.nav > 0) {
    const addedUnits = amount / existing.details.nav
    const totalUnits = Number((existing.details.units + addedUnits).toFixed(4))
    const newInvested = existing.investedAmount + amount
    nextDetails = {
      ...existing.details,
      units: totalUnits,
      averagePurchaseNav: Number((newInvested / totalUnits).toFixed(2)),
    }
  }

  const updated = {
    ...existing,
    investedAmount: existing.investedAmount + amount,
    currentValue: existing.currentValue + amount,
    contributions: nextContributions,
    updatedAt: now,
    details: nextDetails,
  } as Investment

  return {
    records: records.map((item) => (item.id === id ? updated : item)),
    updated,
  }
}
