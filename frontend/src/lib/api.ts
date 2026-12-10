import type {
  EntryReport,
  OverallReport,
  ReportFilter,
  Source,
  SourceInput,
  SourceReport,
  Transaction,
  TransactionInput,
  TransactionType,
} from '../types/hisab'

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

async function requestJson<T>(path: string, init?: RequestInit, timeoutMs = 3000): Promise<T> {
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
    if (err instanceof Error && (err.name === 'AbortError' || err instanceof TypeError)) {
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
  await requestJson<void>(`/api/sources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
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

function buildReportParams(filter: ReportFilter): string {
  const params = new URLSearchParams({
    periodType: filter.periodType,
    year: String(filter.year),
    month: String(filter.month),
    halfYearMode: filter.halfYearMode,
    includeRollover: String(filter.includeRollover),
  })
  return params.toString()
}

export async function fetchOverallReportApi(filter: ReportFilter): Promise<OverallReport> {
  return requestJson<OverallReport>(`/api/reports/overall?${buildReportParams(filter)}`)
}

export async function fetchSourceReportApi(filter: ReportFilter): Promise<SourceReport> {
  return requestJson<SourceReport>(`/api/reports/sources?${buildReportParams(filter)}`)
}

export async function fetchEntryReportApi(
  filter: ReportFilter,
  options?: { sourceId?: string; type?: TransactionType | 'ALL'; search?: string },
): Promise<EntryReport> {
  const params = new URLSearchParams(buildReportParams(filter))
  if (options?.sourceId && options.sourceId !== 'ALL') params.set('sourceId', options.sourceId)
  if (options?.type && options.type !== 'ALL') params.set('type', options.type)
  if (options?.search?.trim()) params.set('search', options.search.trim())
  return requestJson<EntryReport>(`/api/reports/entries?${params.toString()}`)
}

export async function resetDemoApi(): Promise<void> {
  await requestJson<void>('/api/demo/reset', { method: 'POST' })
}
