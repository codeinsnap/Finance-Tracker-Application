import type { Investment } from '../../types/investment.ts'

export function calculateAbsoluteReturn(investedAmount: number, currentValue: number): number {
  return currentValue - investedAmount
}

export function calculateReturnPercentage(investedAmount: number, currentValue: number): number {
  if (investedAmount <= 0) return 0
  return ((currentValue - investedAmount) / investedAmount) * 100
}

export function formatDate(dateString: string): string {
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return dateString
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(parsed)
}

export function getInvestmentSubtitle(investment: Investment): string {
  switch (investment.type) {
    case 'FD':
      return `${investment.details.bankName} · ${investment.details.interestRate}% p.a.`
    case 'STOCK':
      return `${investment.details.symbol} · ${investment.details.exchange}`
    case 'MF':
      return `${investment.details.fundHouse} · ${investment.details.category.toUpperCase()}`
    case 'PPF':
      return `A/C ${investment.details.accountNumber} · ${investment.details.interestRate}% p.a.`
    case 'NPS':
      return `PRAN ${investment.details.pran} · ${investment.details.tier}`
  }
}

interface CashFlow {
  amount: number
  date: Date
}

function solveXirr(flows: CashFlow[]): number | null {
  if (flows.length < 2) return null
  const firstDate = flows[0].date.getTime()
  const years = flows.map((flow) => (flow.date.getTime() - firstDate) / (365 * 24 * 60 * 60 * 1000))
  if (Math.max(...years) < 30 / 365) return null

  let rate = 0.12
  for (let iteration = 0; iteration < 50; iteration += 1) {
    let npv = 0
    let derivative = 0
    for (let index = 0; index < flows.length; index += 1) {
      const t = years[index]
      const base = 1 + rate
      if (base <= 0) return null
      const factor = Math.pow(base, t)
      npv += flows[index].amount / factor
      derivative -= (t * flows[index].amount) / (factor * base)
    }

    if (Math.abs(npv) < 1e-5) {
      const pct = rate * 100
      return Number.isFinite(pct) && pct > -99 && pct < 500 ? pct : null
    }
    if (Math.abs(derivative) < 1e-9) break

    const nextRate = rate - npv / derivative
    if (!Number.isFinite(nextRate) || nextRate <= -0.99 || nextRate > 10) break
    rate = nextRate
  }

  return null
}

/**
 * Estimates XIRR (%) using recorded contributions when they cover the invested principal,
 * falling back to annualized CAGR from startDate -> valuation date for single/partial histories.
 */
export function calculateXIRR(investment: Investment): number | null {
  if (investment.investedAmount <= 0 || investment.currentValue <= 0) return null

  const endDate =
    investment.status === 'active'
      ? new Date()
      : new Date(investment.updatedAt || investment.startDate)

  const contributions = investment.contributions ?? []
  const contribTotal = contributions.reduce((sum, entry) => sum + entry.amount, 0)

  if (contributions.length >= 2 && Math.abs(contribTotal - investment.investedAmount) < 1) {
    const flows: CashFlow[] = contributions
      .map((entry) => ({ amount: -entry.amount, date: new Date(entry.date) }))
      .concat({ amount: investment.currentValue, date: endDate })
      .sort((a, b) => a.date.getTime() - b.date.getTime())

    const solved = solveXirr(flows)
    if (solved !== null) return solved
  }

  const start = new Date(investment.startDate)
  if (Number.isNaN(start.getTime())) return null
  const years = (endDate.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
  if (years < 30 / 365.25) return null

  const cagr = (Math.pow(investment.currentValue / investment.investedAmount, 1 / years) - 1) * 100
  return Number.isFinite(cagr) ? cagr : null
}
