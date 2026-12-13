import { Briefcase, Landmark, PieChart, ShieldCheck, TrendingUp, type LucideIcon } from 'lucide-react'
import type {
  FDInvestment,
  Investment,
  InvestmentStatus,
  InvestmentType,
  MFInvestment,
  NPSInvestment,
  PPFInvestment,
  StockInvestment,
} from '../../../types/investment.ts'
import { formatDate } from '../investmentUtils.ts'

export interface InvestmentTypeMeta {
  type: InvestmentType
  label: string
  shortLabel: string
  description: string
  icon: LucideIcon
  badgeClass: string
  iconBgClass: string
  supportsContributions: boolean
}

export const INVESTMENT_TYPE_META: Record<InvestmentType, InvestmentTypeMeta> = {
  FD: {
    type: 'FD',
    label: 'Fixed Deposit',
    shortLabel: 'FD',
    description: 'Bank term deposits with guaranteed fixed returns',
    icon: Landmark,
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
    iconBgClass: 'bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
    supportsContributions: false,
  },
  STOCK: {
    type: 'STOCK',
    label: 'Stocks / Equity',
    shortLabel: 'STOCK',
    description: 'Direct listed equities on NSE or BSE',
    icon: TrendingUp,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    iconBgClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
    supportsContributions: true,
  },
  MF: {
    type: 'MF',
    label: 'Mutual Fund',
    shortLabel: 'MF',
    description: 'SIP or lump-sum mutual fund schemes',
    icon: PieChart,
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    iconBgClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    supportsContributions: true,
  },
  PPF: {
    type: 'PPF',
    label: 'Public Provident Fund',
    shortLabel: 'PPF',
    description: 'Government-backed long-term tax-exempt savings',
    icon: ShieldCheck,
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
    iconBgClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300',
    supportsContributions: true,
  },
  NPS: {
    type: 'NPS',
    label: 'National Pension Scheme',
    shortLabel: 'NPS',
    description: 'Market-linked retirement corpus across asset classes',
    icon: Briefcase,
    badgeClass: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300',
    iconBgClass: 'bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
    supportsContributions: true,
  },
}

export const INVESTMENT_STATUS_META: Record<
  InvestmentStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  active: {
    label: 'Active',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  matured: {
    label: 'Matured',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
  closed: {
    label: 'Closed',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    dotClass: 'bg-slate-400',
  },
}

export interface DetailFieldDescriptor<T extends Investment> {
  key: string
  label: string
  spanFull?: boolean
  getValue: (investment: T, formatAmount: (amountInINR: number) => string) => string
}

const payoutLabels: Record<FDInvestment['details']['interestPayout'], string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  'on-maturity': 'On maturity',
}

const mfCategoryLabels: Record<MFInvestment['details']['category'], string> = {
  equity: 'Equity',
  debt: 'Debt',
  hybrid: 'Hybrid',
  elss: 'ELSS (Tax Saver)',
  index: 'Index Fund',
  liquid: 'Liquid',
}

const ppfFrequencyLabels: Record<PPFInvestment['details']['contributionFrequency'], string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
  flexible: 'Flexible',
}

type DetailFieldsConfig = {
  [K in InvestmentType]: DetailFieldDescriptor<Extract<Investment, { type: K }>>[]
}

export const INVESTMENT_DETAIL_FIELDS: DetailFieldsConfig = {
  FD: [
    { key: 'bankName', label: 'Bank / Institution', getValue: (inv: FDInvestment) => inv.details.bankName },
    {
      key: 'principalAmount',
      label: 'Principal amount',
      getValue: (inv, fmt) => fmt(inv.details.principalAmount),
    },
    {
      key: 'interestRate',
      label: 'Interest rate (annual)',
      getValue: (inv) => `${inv.details.interestRate.toFixed(2)}% p.a.`,
    },
    {
      key: 'tenureMonths',
      label: 'Tenure',
      getValue: (inv) => `${inv.details.tenureMonths} months`,
    },
    {
      key: 'maturityDate',
      label: 'Maturity date',
      getValue: (inv) => formatDate(inv.details.maturityDate),
    },
    {
      key: 'interestPayout',
      label: 'Interest payout',
      getValue: (inv) => payoutLabels[inv.details.interestPayout],
    },
  ],
  STOCK: [
    { key: 'symbol', label: 'Ticker / Symbol', getValue: (inv: StockInvestment) => inv.details.symbol },
    { key: 'exchange', label: 'Exchange', getValue: (inv) => inv.details.exchange },
    { key: 'quantity', label: 'Quantity', getValue: (inv) => `${inv.details.quantity.toLocaleString()} shares` },
    {
      key: 'averageBuyPrice',
      label: 'Average buy price',
      getValue: (inv, fmt) => fmt(inv.details.averageBuyPrice),
    },
    {
      key: 'currentPrice',
      label: 'Current market price',
      getValue: (inv, fmt) => fmt(inv.details.currentPrice),
    },
    {
      key: 'sector',
      label: 'Sector',
      getValue: (inv) => inv.details.sector?.trim() || 'Not specified',
    },
  ],
  MF: [
    {
      key: 'schemeName',
      label: 'Scheme name',
      spanFull: true,
      getValue: (inv: MFInvestment) => inv.details.schemeName,
    },
    { key: 'fundHouse', label: 'Fund house', getValue: (inv) => inv.details.fundHouse },
    { key: 'folioNumber', label: 'Folio number', getValue: (inv) => inv.details.folioNumber },
    { key: 'category', label: 'Category', getValue: (inv) => mfCategoryLabels[inv.details.category] },
    { key: 'units', label: 'Units held', getValue: (inv) => inv.details.units.toFixed(4) },
    { key: 'nav', label: 'Current NAV', getValue: (inv, fmt) => fmt(inv.details.nav) },
    {
      key: 'averagePurchaseNav',
      label: 'Average purchase NAV',
      getValue: (inv, fmt) => fmt(inv.details.averagePurchaseNav),
    },
  ],
  PPF: [
    { key: 'accountNumber', label: 'PPF account number', getValue: (inv: PPFInvestment) => inv.details.accountNumber },
    {
      key: 'currentBalance',
      label: 'Current balance',
      getValue: (inv, fmt) => fmt(inv.details.currentBalance),
    },
    {
      key: 'financialYearContribution',
      label: 'Financial year contribution',
      getValue: (inv, fmt) => fmt(inv.details.financialYearContribution),
    },
    {
      key: 'interestRate',
      label: 'Current interest rate',
      getValue: (inv) => `${inv.details.interestRate.toFixed(2)}% p.a.`,
    },
    {
      key: 'maturityDate',
      label: 'Maturity date',
      getValue: (inv) => formatDate(inv.details.maturityDate),
    },
    {
      key: 'contributionFrequency',
      label: 'Contribution frequency',
      getValue: (inv) => ppfFrequencyLabels[inv.details.contributionFrequency],
    },
  ],
  NPS: [
    { key: 'pran', label: 'PRAN', getValue: (inv: NPSInvestment) => inv.details.pran },
    { key: 'tier', label: 'Account tier', getValue: (inv) => inv.details.tier },
    { key: 'fundManager', label: 'Pension fund manager', getValue: (inv) => inv.details.fundManager },
    {
      key: 'currentCorpus',
      label: 'Current corpus',
      getValue: (inv, fmt) => fmt(inv.details.currentCorpus),
    },
    {
      key: 'contributionAmount',
      label: 'Contribution amount',
      getValue: (inv, fmt) => fmt(inv.details.contributionAmount),
    },
    {
      key: 'allocation',
      label: 'Asset allocation (E / C / G)',
      getValue: (inv) =>
        `${inv.details.allocation.equity}% Equity · ${inv.details.allocation.corporate}% Corporate · ${inv.details.allocation.government}% Govt`,
    },
  ],
}

export function getDetailFieldsForInvestment<T extends Investment>(
  investment: T,
): DetailFieldDescriptor<T>[] {
  return INVESTMENT_DETAIL_FIELDS[investment.type] as DetailFieldDescriptor<T>[]
}
