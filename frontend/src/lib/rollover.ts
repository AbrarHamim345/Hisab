import type {
  CarryForwardStatus,
  EntryReport,
  HalfYearMode,
  MonthBucket,
  OverallReport,
  PeriodType,
  ReportFilter,
  Source,
  SourceReport,
  SourceReportItem,
  SubCategoryBreakdown,
  Transaction,
  TransactionType,
} from '../types/hisab'
import { formatMonthLabel } from './currency'

function toYearMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

function parseYearMonth(ym: string): { year: number; month: number } {
  const [y, m] = ym.split('-').map(Number)
  return { year: y, month: m }
}

function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta
  const nextYear = Math.floor(idx / 12)
  const nextMonth = ((idx % 12) + 12) % 12 + 1
  return { year: nextYear, month: nextMonth }
}

function enumerateMonths(startYm: string, endYm: string): string[] {
  const start = parseYearMonth(startYm)
  const end = parseYearMonth(endYm)
  const result: string[] = []
  let cursor = start
  let guard = 0
  while (
    (cursor.year < end.year || (cursor.year === end.year && cursor.month <= end.month)) &&
    guard < 240
  ) {
    result.push(toYearMonth(cursor.year, cursor.month))
    cursor = addMonths(cursor.year, cursor.month, 1)
    guard += 1
  }
  return result
}

function lastDayOfMonth(year: number, month: number): string {
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${toYearMonth(year, month)}-${String(day).padStart(2, '0')}`
}

export function getCarryForwardStatus(balance: number): CarryForwardStatus {
  if (Math.abs(balance) < 0.005) return 'BALANCED'
  return balance > 0 ? 'SURPLUS' : 'DEFICIT'
}

export function resolvePeriodWindow(
  periodType: PeriodType,
  year: number,
  month: number,
  halfYearMode: HalfYearMode,
): {
  startYm: string
  endYm: string
  startDate: string
  endDate: string
  periodLabel: string
} {
  if (periodType === 'MONTHLY') {
    const ym = toYearMonth(year, month)
    const fullMonthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    return {
      startYm: ym,
      endYm: ym,
      startDate: `${ym}-01`,
      endDate: lastDayOfMonth(year, month),
      periodLabel: fullMonthName,
    }
  }

  if (periodType === 'HALF_YEARLY') {
    if (halfYearMode === 'CALENDAR_HALF') {
      const isH1 = month <= 6
      const startMonth = isH1 ? 1 : 7
      const endMonth = isH1 ? 6 : 12
      const startYm = toYearMonth(year, startMonth)
      const endYm = toYearMonth(year, endMonth)
      return {
        startYm,
        endYm,
        startDate: `${startYm}-01`,
        endDate: lastDayOfMonth(year, endMonth),
        periodLabel: isH1 ? `H1 (Jan–Jun ${year})` : `H2 (Jul–Dec ${year})`,
      }
    }

    const start = addMonths(year, month, -5)
    const startYm = toYearMonth(start.year, start.month)
    const endYm = toYearMonth(year, month)
    return {
      startYm,
      endYm,
      startDate: `${startYm}-01`,
      endDate: lastDayOfMonth(year, month),
      periodLabel: `Rolling 6M (${formatMonthLabel(startYm)} – ${formatMonthLabel(endYm)})`,
    }
  }

  const startYm = toYearMonth(year, 1)
  const endYm = toYearMonth(year, 12)
  return {
    startYm,
    endYm,
    startDate: `${startYm}-01`,
    endDate: lastDayOfMonth(year, 12),
    periodLabel: `Full Year ${year}`,
  }
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function computePriorCarryForward(transactions: Transaction[], startYm: string): number {
  let balance = 0
  for (const tx of transactions) {
    const ym = tx.date.slice(0, 7)
    if (ym < startYm) {
      balance += tx.type === 'INCOME' ? tx.amount : -tx.amount
    }
  }
  return roundMoney(balance)
}

export function computeOverallReport(
  transactions: Transaction[],
  filter: ReportFilter,
): OverallReport {
  const window = resolvePeriodWindow(
    filter.periodType,
    filter.year,
    filter.month,
    filter.halfYearMode,
  )
  const monthKeys = enumerateMonths(window.startYm, window.endYm)
  const priorClosing = computePriorCarryForward(transactions, window.startYm)
  const openingCarryForward = filter.includeRollover ? priorClosing : 0

  const monthAggregates = new Map<string, { income: number; expense: number }>()
  for (const ym of monthKeys) {
    monthAggregates.set(ym, { income: 0, expense: 0 })
  }

  for (const tx of transactions) {
    const ym = tx.date.slice(0, 7)
    const entry = monthAggregates.get(ym)
    if (!entry) continue
    if (tx.type === 'INCOME') {
      entry.income += tx.amount
    } else {
      entry.expense += tx.amount
    }
  }

  let runningBalance = openingCarryForward
  let totalIncome = 0
  let totalExpense = 0

  const buckets: MonthBucket[] = monthKeys.map((ym) => {
    const agg = monthAggregates.get(ym) ?? { income: 0, expense: 0 }
    const income = roundMoney(agg.income)
    const expense = roundMoney(agg.expense)
    const netPeriod = roundMoney(income - expense)
    const openingRollover = roundMoney(runningBalance)
    const closingBalance = roundMoney(openingRollover + netPeriod)
    runningBalance = closingBalance
    totalIncome = roundMoney(totalIncome + income)
    totalExpense = roundMoney(totalExpense + expense)

    return {
      yearMonth: ym,
      label: formatMonthLabel(ym),
      openingRollover,
      income,
      expense,
      netPeriod,
      closingBalance,
      status: getCarryForwardStatus(closingBalance),
    }
  })

  const netPeriodDelta = roundMoney(totalIncome - totalExpense)
  const closingBalance = roundMoney(openingCarryForward + netPeriodDelta)

  return {
    periodType: filter.periodType,
    halfYearMode: filter.halfYearMode,
    includeRollover: filter.includeRollover,
    startDate: window.startDate,
    endDate: window.endDate,
    periodLabel: window.periodLabel,
    openingCarryForward,
    totalIncome,
    totalExpense,
    netPeriodDelta,
    closingBalance,
    carryForwardStatus: getCarryForwardStatus(closingBalance),
    buckets,
  }
}

export function computeSourceReport(
  sources: Source[],
  transactions: Transaction[],
  filter: ReportFilter,
): SourceReport {
  const overall = computeOverallReport(transactions, filter)
  const periodTx = transactions.filter(
    (tx) => tx.date >= overall.startDate && tx.date <= overall.endDate,
  )

  const bySource = new Map<
    string,
    { amount: number; count: number; subTotals: Map<string, { amount: number; count: number }> }
  >()
  for (const tx of periodTx) {
    const prev = bySource.get(tx.sourceId) ?? {
      amount: 0,
      count: 0,
      subTotals: new Map<string, { amount: number; count: number }>(),
    }
    const subKey = tx.subCategoryId || `sub-default-${tx.sourceId}`
    const prevSub = prev.subTotals.get(subKey) ?? { amount: 0, count: 0 }
    prev.subTotals.set(subKey, {
      amount: roundMoney(prevSub.amount + tx.amount),
      count: prevSub.count + 1,
    })
    bySource.set(tx.sourceId, {
      amount: roundMoney(prev.amount + tx.amount),
      count: prev.count + 1,
      subTotals: prev.subTotals,
    })
  }

  const buildItems = (kind: Source['kind'], kindTotal: number): SourceReportItem[] =>
    sources
      .filter((s) => s.kind === kind)
      .map((source) => {
        const stats = bySource.get(source.id) ?? {
          amount: 0,
          count: 0,
          subTotals: new Map<string, { amount: number; count: number }>(),
        }
        const sharePercent =
          kindTotal > 0 ? Math.round((stats.amount / kindTotal) * 1000) / 10 : 0

        const subs: SubCategoryBreakdown[] = (source.subCategories ?? [])
          .map((sub) => {
            const subStats = stats.subTotals.get(sub.id) ?? { amount: 0, count: 0 }
            const subShare =
              stats.amount > 0 ? Math.round((subStats.amount / stats.amount) * 1000) / 10 : 0
            return {
              subCategoryId: sub.id,
              subCategoryName: sub.name,
              description: sub.description,
              entryCount: subStats.count,
              totalAmount: subStats.amount,
              sharePercent: subShare,
            }
          })
          .sort((a, b) => b.totalAmount - a.totalAmount || a.subCategoryName.localeCompare(b.subCategoryName))

        return {
          sourceId: source.id,
          sourceName: source.name,
          kind: source.kind,
          description: source.description,
          totalAmount: stats.amount,
          sharePercent,
          entryCount: stats.count,
          subCategories: subs,
        }
      })
      .sort((a, b) => b.totalAmount - a.totalAmount)

  return {
    periodLabel: overall.periodLabel,
    startDate: overall.startDate,
    endDate: overall.endDate,
    includeRollover: overall.includeRollover,
    openingCarryForward: overall.openingCarryForward,
    totalIncome: overall.totalIncome,
    totalExpense: overall.totalExpense,
    closingBalance: overall.closingBalance,
    incomeSources: buildItems('INCOME', overall.totalIncome),
    expenseSources: buildItems('EXPENSE', overall.totalExpense),
  }
}

export function computeEntryReport(
  sources: Source[],
  transactions: Transaction[],
  filter: ReportFilter,
  options?: {
    sourceId?: string
    subCategoryId?: string
    type?: TransactionType | 'ALL'
    search?: string
  },
): EntryReport {
  const window = resolvePeriodWindow(
    filter.periodType,
    filter.year,
    filter.month,
    filter.halfYearMode,
  )
  const sourceNameById = new Map(sources.map((s) => [s.id, s.name]))
  const subNameById = new Map<string, string>()
  for (const src of sources) {
    for (const sub of src.subCategories ?? []) {
      subNameById.set(sub.id, sub.name)
    }
  }

  const query = options?.search?.trim().toLowerCase() ?? ''

  const entries = transactions
    .filter((tx) => tx.date >= window.startDate && tx.date <= window.endDate)
    .filter((tx) => (!options?.sourceId || options.sourceId === 'ALL' ? true : tx.sourceId === options.sourceId))
    .filter((tx) =>
      !options?.subCategoryId || options.subCategoryId === 'ALL'
        ? true
        : tx.subCategoryId === options.subCategoryId,
    )
    .filter((tx) => (!options?.type || options.type === 'ALL' ? true : tx.type === options.type))
    .map((tx) => ({
      ...tx,
      sourceName: tx.sourceName ?? sourceNameById.get(tx.sourceId) ?? 'Uncategorized',
      subCategoryName:
        (tx.subCategoryId ? subNameById.get(tx.subCategoryId) : undefined) ??
        tx.subCategoryName ??
        'General',
      impactAmount: tx.type === 'INCOME' ? tx.amount : -tx.amount,
    }))
    .filter((tx) => {
      if (!query) return true
      return (
        tx.note.toLowerCase().includes(query) ||
        (tx.sourceName ?? '').toLowerCase().includes(query) ||
        (tx.subCategoryName ?? '').toLowerCase().includes(query) ||
        tx.date.includes(query)
      )
    })
    .sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)))

  let totalIncome = 0
  let totalExpense = 0
  for (const tx of entries) {
    if (tx.type === 'INCOME') totalIncome += tx.amount
    else totalExpense += tx.amount
  }

  return {
    periodLabel: window.periodLabel,
    startDate: window.startDate,
    endDate: window.endDate,
    totalCount: entries.length,
    totalIncome: roundMoney(totalIncome),
    totalExpense: roundMoney(totalExpense),
    entries,
  }
}
