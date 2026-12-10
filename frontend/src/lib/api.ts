import type {
  CarryForwardStatus,
  EntryReport,
  HalfYearMode,
  MonthBucket,
  OverallReport,
  PeriodType,
  ReportFilter,
  Source,
  SourceInput,
  SourceReport,
  SourceReportItem,
  SubCategory,
  SubCategoryInput,
  Transaction,
  TransactionInput,
  TransactionType,
} from '../types/hisab'
import { getCarryForwardStatus } from './rollover'

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0
}

export class ApiUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiUnavailableError'
  }
}

async function requestJson<T>(path: string, init?: RequestInit, timeoutMs = 10000): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiUnavailableError('VITE_API_BASE_URL is not configured')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    })

    if (!response.ok) {
      let detail = `Request failed (${response.status})`
      try {
        const body = (await response.json()) as { message?: string; error?: string }
        detail = body.message ?? body.error ?? detail
      } catch {
        // Keep status message
      }
      throw new Error(detail)
    }

    if (response.status === 204) {
      return undefined as T
    }

    return (await response.json()) as T
  } catch (err) {
    if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TypeError')) {
      throw new ApiUnavailableError('Backend API is unreachable')
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchAllSources(): Promise<Source[]> {
  return requestJson<Source[]>('/api/sources')
}

export async function fetchAllTransactions(): Promise<Transaction[]> {
  return requestJson<Transaction[]>('/api/transactions')
}

export async function createSourceApi(input: SourceInput): Promise<Source> {
  return requestJson<Source>('/api/sources', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateSourceApi(id: string, input: SourceInput): Promise<Source> {
  return requestJson<Source>(`/api/sources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export async function deleteSourceApi(id: string): Promise<void> {
  await requestJson<void>(`/api/sources/${encodeURIComponent(id)}?cascade=true`, {
    method: 'DELETE',
  })
}

export async function createSubCategoryApi(
  sourceId: string,
  input: SubCategoryInput,
): Promise<SubCategory> {
  return requestJson<SubCategory>(
    `/api/sources/${encodeURIComponent(sourceId)}/subcategories`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  )
}

export async function updateSubCategoryApi(
  sourceId: string,
  subCategoryId: string,
  input: SubCategoryInput,
): Promise<SubCategory> {
  return requestJson<SubCategory>(
    `/api/sources/${encodeURIComponent(sourceId)}/subcategories/${encodeURIComponent(subCategoryId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
  )
}

export async function deleteSubCategoryApi(sourceId: string, subCategoryId: string): Promise<void> {
  await requestJson<void>(
    `/api/sources/${encodeURIComponent(sourceId)}/subcategories/${encodeURIComponent(subCategoryId)}`,
    {
      method: 'DELETE',
    },
  )
}

export async function createTransactionApi(input: TransactionInput): Promise<Transaction> {
  return requestJson<Transaction>('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateTransactionApi(
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  return requestJson<Transaction>(`/api/transactions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export async function deleteTransactionApi(id: string): Promise<void> {
  await requestJson<void>(`/api/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

function toAnchorParam(filter: ReportFilter): string {
  return `${filter.year}-${String(filter.month).padStart(2, '0')}`
}

function buildReportParams(filter: ReportFilter): string {
  const params = new URLSearchParams({
    period: filter.periodType,
    anchor: toAnchorParam(filter),
    halfYearMode: filter.halfYearMode,
    includeRollover: String(filter.includeRollover),
  })
  return params.toString()
}

interface BackendMonthBucketDto {
  month: string
  label: string
  openingCarryForward: number
  income: number
  expense: number
  periodNet: number
  closingBalance: number
}

interface BackendOverallReportDto {
  period: PeriodType
  halfYearMode: HalfYearMode
  anchor: string
  startDate: string
  endDate: string
  label: string
  includeRollover: boolean
  openingCarryForward: number
  totalIncome: number
  totalExpense: number
  periodNet: number
  closingBalance: number
  status: CarryForwardStatus
  periodBuckets: BackendMonthBucketDto[]
}

interface BackendSourceReportDto {
  period: PeriodType
  startDate: string
  endDate: string
  label: string
  includeRollover: boolean
  openingCarryForward: number
  totalIncome: number
  totalExpense: number
  closingBalance: number
  incomeSources: SourceReportItem[]
  expenseSources: SourceReportItem[]
}

interface BackendEntryReportDto {
  period: PeriodType
  startDate: string
  endDate: string
  label: string
  totalCount: number
  totalIncome: number
  totalExpense: number
  netAmount: number
  entries: Transaction[]
}

export async function fetchOverallReportApi(filter: ReportFilter): Promise<OverallReport> {
  const dto = await requestJson<BackendOverallReportDto>(
    `/api/reports/summary?${buildReportParams(filter)}`,
  )
  const buckets: MonthBucket[] = (dto.periodBuckets ?? []).map((b) => ({
    yearMonth: b.month,
    label: b.label,
    openingRollover: b.openingCarryForward,
    income: b.income,
    expense: b.expense,
    netPeriod: b.periodNet,
    closingBalance: b.closingBalance,
    status: getCarryForwardStatus(b.closingBalance),
  }))

  return {
    periodType: dto.period,
    halfYearMode: dto.halfYearMode,
    includeRollover: dto.includeRollover,
    startDate: dto.startDate,
    endDate: dto.endDate,
    periodLabel: dto.label,
    openingCarryForward: dto.openingCarryForward,
    totalIncome: dto.totalIncome,
    totalExpense: dto.totalExpense,
    netPeriodDelta: dto.periodNet,
    closingBalance: dto.closingBalance,
    carryForwardStatus: dto.status,
    buckets,
  }
}

export async function fetchSourceReportApi(filter: ReportFilter): Promise<SourceReport> {
  const dto = await requestJson<BackendSourceReportDto>(
    `/api/reports/sources?${buildReportParams(filter)}`,
  )
  return {
    periodLabel: dto.label,
    startDate: dto.startDate,
    endDate: dto.endDate,
    includeRollover: dto.includeRollover,
    openingCarryForward: dto.openingCarryForward,
    totalIncome: dto.totalIncome,
    totalExpense: dto.totalExpense,
    closingBalance: dto.closingBalance,
    incomeSources: dto.incomeSources ?? [],
    expenseSources: dto.expenseSources ?? [],
  }
}

export async function fetchEntryReportApi(
  filter: ReportFilter,
  options?: {
    sourceId?: string
    subCategoryId?: string
    type?: TransactionType | 'ALL'
    search?: string
  },
): Promise<EntryReport> {
  const params = new URLSearchParams(buildReportParams(filter))
  if (options?.sourceId && options.sourceId !== 'ALL') params.set('sourceId', options.sourceId)
  if (options?.subCategoryId && options.subCategoryId !== 'ALL') {
    params.set('subCategoryId', options.subCategoryId)
  }
  if (options?.type && options.type !== 'ALL') params.set('type', options.type)
  if (options?.search?.trim()) params.set('search', options.search.trim())

  const dto = await requestJson<BackendEntryReportDto>(`/api/reports/entries?${params.toString()}`)
  return {
    periodLabel: dto.label,
    startDate: dto.startDate,
    endDate: dto.endDate,
    totalCount: dto.totalCount,
    totalIncome: dto.totalIncome,
    totalExpense: dto.totalExpense,
    entries: dto.entries ?? [],
  }
}

export async function resetDemoApi(): Promise<void> {
  await requestJson<void>('/api/demo/reset?anchor=2026-12', { method: 'POST' })
}

export async function clearAllApi(): Promise<void> {
  await requestJson<void>('/api/demo/clear', { method: 'POST' })
}
