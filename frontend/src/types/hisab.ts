export type SourceKind = 'INCOME' | 'EXPENSE'
export type TransactionType = 'INCOME' | 'EXPENSE'
export type PeriodType = 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY'
export type HalfYearMode = 'CALENDAR_HALF' | 'ROLLING'
export type CarryForwardStatus = 'SURPLUS' | 'DEFICIT' | 'BALANCED'
export type WorkspaceTab = 'dashboard' | 'sources' | 'reports'
export type ReportSubTab = 'overall' | 'sources' | 'entries'
export type ConnectionMode = 'api-live' | 'demo-local'

export interface Transaction {
  id: string
  sourceId: string
  sourceName?: string
  type: TransactionType
  amount: number
  date: string
  note: string
  impactAmount?: number
  entryCategory?: string
}

export interface Source {
  id: string
  name: string
  kind: SourceKind
  description: string
  transactions?: Transaction[]
  totalAmount?: number
  transactionCount?: number
}

export interface SourceInput {
  name: string
  kind: SourceKind
  description: string
}

export interface TransactionInput {
  sourceId: string
  type: TransactionType
  amount: number
  date: string
  note: string
}

export interface MonthBucket {
  yearMonth: string
  label: string
  openingRollover: number
  income: number
  expense: number
  netPeriod: number
  closingBalance: number
  status: CarryForwardStatus
}

export interface OverallReport {
  periodType: PeriodType
  halfYearMode: HalfYearMode
  includeRollover: boolean
  startDate: string
  endDate: string
  periodLabel: string
  openingCarryForward: number
  totalIncome: number
  totalExpense: number
  netPeriodDelta: number
  closingBalance: number
  carryForwardStatus: CarryForwardStatus
  buckets: MonthBucket[]
}

export interface SourceReportItem {
  sourceId: string
  sourceName: string
  kind: SourceKind
  description: string
  totalAmount: number
  sharePercent: number
  entryCount: number
}

export interface SourceReport {
  periodLabel: string
  startDate: string
  endDate: string
  includeRollover: boolean
  openingCarryForward: number
  totalIncome: number
  totalExpense: number
  closingBalance: number
  incomeSources: SourceReportItem[]
  expenseSources: SourceReportItem[]
}

export interface EntryReport {
  periodLabel: string
  startDate: string
  endDate: string
  totalCount: number
  totalIncome: number
  totalExpense: number
  entries: Transaction[]
}

export interface ReportFilter {
  periodType: PeriodType
  year: number
  month: number
  halfYearMode: HalfYearMode
  includeRollover: boolean
}
