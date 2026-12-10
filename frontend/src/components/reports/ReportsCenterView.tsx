import { useMemo, useState } from 'react'
import {
  DownloadSimple,
  Equals,
  Funnel,
  ListBullets,
  MagnifyingGlass,
  Minus,
  PencilSimple,
  Plus,
  SquaresFour,
  Table,
  Trash,
} from '@phosphor-icons/react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useHisabReports } from '../../hooks/useHisabReports'
import { downloadEntriesCsv } from '../../lib/csv'
import {
  formatBdt,
  formatCompactBdt,
  formatDisplayDate,
  formatSignedBdt,
} from '../../lib/currency'
import type {
  ConnectionMode,
  HalfYearMode,
  PeriodType,
  ReportFilter,
  ReportSubTab,
  Source,
  Transaction,
  TransactionType,
} from '../../types/hisab'
import { CarryForwardBadge, GlassCard, cn } from '../ui/GlassPrimitives'

interface ReportsCenterViewProps {
  connectionMode: ConnectionMode
  sources: Source[]
  transactions: Transaction[]
  initialYear: number
  initialMonth: number
  isMutating: boolean
  onEditTransaction: (tx: Transaction) => void
  onDeleteTransaction: (id: string) => Promise<boolean>
}

const REPORT_TABS: Array<{ id: ReportSubTab; label: string; icon: typeof SquaresFour }> = [
  { id: 'overall', label: 'Overall Summary', icon: SquaresFour },
  { id: 'sources', label: 'Source-wise Report', icon: Table },
  { id: 'entries', label: 'Entry-wise Report', icon: ListBullets },
]

export function ReportsCenterView({
  connectionMode,
  sources,
  transactions,
  initialYear,
  initialMonth,
  isMutating,
  onEditTransaction,
  onDeleteTransaction,
}: ReportsCenterViewProps) {
  const [periodType, setPeriodType] = useState<PeriodType>('HALF_YEARLY')
  const [year, setYear] = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)
  const [halfYearMode, setHalfYearMode] = useState<HalfYearMode>('CALENDAR_HALF')
  const [includeRollover, setIncludeRollover] = useState(true)
  const [activeSubTab, setActiveSubTab] = useState<ReportSubTab>('overall')

  // Entry-wise filters
  const [entrySearch, setEntrySearch] = useState('')
  const [entrySourceId, setEntrySourceId] = useState('ALL')
  const [entrySubCategoryId, setEntrySubCategoryId] = useState('ALL')
  const [entryType, setEntryType] = useState<TransactionType | 'ALL'>('ALL')

  const availableSubCategories = useMemo(() => {
    if (entrySourceId !== 'ALL') {
      return sources.find((s) => s.id === entrySourceId)?.subCategories ?? []
    }
    return sources.flatMap((s) =>
      (s.subCategories ?? []).map((sub) => ({
        ...sub,
        name: `${s.name} · ${sub.name}`,
      })),
    )
  }, [sources, entrySourceId])

  const filter: ReportFilter = useMemo(
    () => ({
      periodType,
      year,
      month,
      halfYearMode,
      includeRollover,
    }),
    [periodType, year, month, halfYearMode, includeRollover],
  )

  const entryOptions = useMemo(
    () => ({
      sourceId: entrySourceId,
      subCategoryId: entrySubCategoryId,
      type: entryType,
      search: entrySearch,
    }),
    [entrySourceId, entrySubCategoryId, entryType, entrySearch],
  )

  const { overallReport, sourceReport, entryReport, isFetchingReport } = useHisabReports(
    connectionMode,
    sources,
    transactions,
    filter,
    entryOptions,
  )

  const handleExportCsv = () => {
    const slug = overallReport.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    downloadEntriesCsv(entryReport.entries, `hisab-${slug}-entries.csv`)
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Reports Center</h1>
          <p className="mt-0.5 text-sm text-[#475569]">
            Inspect monthly, 6-month (calendar half or rolling), and yearly cashflow with transparent rollover math.
          </p>
        </div>
        {isFetchingReport && (
          <span className="text-xs font-medium text-[#059669]">Syncing live report...</span>
        )}
      </div>

      {/* Period & Rollover Controls */}
      <GlassCard className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          {/* Period Type Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Reporting Timeframe
            </span>
            <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-[#F1F5F9] p-1">
              {(
                [
                  { id: 'MONTHLY', label: 'Monthly' },
                  { id: 'HALF_YEARLY', label: '6 Months' },
                  { id: 'YEARLY', label: 'Yearly' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPeriodType(option.id)}
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors',
                    periodType === option.id
                      ? 'bg-[#059669] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Half-Year Mode Sub-Toggle */}
          {periodType === 'HALF_YEARLY' && (
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#475569]">
                6-Month Window Mode
              </span>
              <div className="inline-flex rounded-2xl bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => setHalfYearMode('CALENDAR_HALF')}
                  className={cn(
                    'rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
                    halfYearMode === 'CALENDAR_HALF'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  Calendar Half (Jan–Jun / Jul–Dec)
                </button>
                <button
                  type="button"
                  onClick={() => setHalfYearMode('ROLLING')}
                  className={cn(
                    'rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
                    halfYearMode === 'ROLLING'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  Rolling Last 6 Months
                </button>
              </div>
            </div>
          )}

          {/* Anchor Date & Rollover Toggle */}
          <div className="flex flex-wrap items-end gap-4">
            {periodType === 'YEARLY' ? (
              <div>
                <label
                  htmlFor="report-year-select"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Anchor Year
                </label>
                <select
                  id="report-year-select"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="font-numeric rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A]"
                >
                  {[2024, 2025, 2026, 2027].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="report-month-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Anchor Month
                </label>
                <input
                  id="report-month-input"
                  type="month"
                  value={`${year}-${String(month).padStart(2, '0')}`}
                  onChange={(e) => {
                    const [y, m] = e.target.value.split('-').map(Number)
                    if (y && m) {
                      setYear(y)
                      setMonth(m)
                    }
                  }}
                  className="font-numeric rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A]"
                />
              </div>
            )}

            <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white/90 px-3.5 py-2">
              <div>
                <span id="rollover-toggle-label" className="block text-xs font-semibold text-[#0F172A]">
                  Include Previous Rollover
                </span>
                <span className="block text-[11px] text-[#64748B]">
                  {includeRollover ? 'Carry-forward enabled' : 'Period isolated (৳0 start)'}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={includeRollover}
                aria-labelledby="rollover-toggle-label"
                onClick={() => setIncludeRollover((prev) => !prev)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                  includeRollover ? 'bg-[#059669]' : 'bg-[#CBD5E1]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform',
                    includeRollover ? 'translate-x-6' : 'translate-x-1',
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Step-by-Step Rollover Math Card */}
      <GlassCard variant="ash" className="border-[#E2E8F0]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Rollover Math · {overallReport.periodLabel}
              </h2>
              <CarryForwardBadge status={overallReport.carryForwardStatus} />
            </div>
            <p className="mt-1 text-sm text-[#475569]">
              {includeRollover
                ? overallReport.openingCarryForward > 0
                  ? `Prior closing surplus (${formatSignedBdt(overallReport.openingCarryForward)}) carried into ${overallReport.periodLabel}.`
                  : overallReport.openingCarryForward < 0
                    ? `Prior closing deficit (${formatSignedBdt(overallReport.openingCarryForward)}) carried in and offsets this period's income.`
                    : `No prior balance existed before ${overallReport.startDate}; period opens at ৳0.`
                : `Previous rollover excluded — ${overallReport.periodLabel} starts fresh from ৳0.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <div className="rounded-xl border border-white bg-white px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Opening
              </span>
              <span
                className={cn(
                  'font-numeric font-semibold',
                  overallReport.openingCarryForward < 0
                    ? 'text-[#E11D48]'
                    : overallReport.openingCarryForward > 0
                      ? 'text-[#059669]'
                      : 'text-[#0F172A]',
                )}
              >
                {formatSignedBdt(overallReport.openingCarryForward)}
              </span>
            </div>
            <Plus size={14} weight="bold" className="text-[#64748B]" aria-hidden="true" />
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#065F46]">
                Income
              </span>
              <span className="font-numeric font-semibold text-[#059669]">
                {formatBdt(overallReport.totalIncome)}
              </span>
            </div>
            <Minus size={14} weight="bold" className="text-[#64748B]" aria-hidden="true" />
            <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#BE123C]">
                Expense
              </span>
              <span className="font-numeric font-semibold text-[#E11D48]">
                {formatBdt(overallReport.totalExpense)}
              </span>
            </div>
            <Equals size={14} weight="bold" className="text-[#64748B]" aria-hidden="true" />
            <div
              className={cn(
                'rounded-xl border px-3 py-2',
                overallReport.closingBalance < 0
                  ? 'border-[#FECDD3] bg-[#FFF1F2]'
                  : 'border-[#A7F3D0] bg-[#ECFDF5]',
              )}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                Closing
              </span>
              <span
                className={cn(
                  'font-numeric font-bold',
                  overallReport.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#059669]',
                )}
              >
                {formatSignedBdt(overallReport.closingBalance)}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Report Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Report granularity tabs"
        className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#E2E8F0] bg-white/85 p-1"
      >
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeSubTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSubTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                active
                  ? 'bg-[#059669] text-white shadow-sm'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
              )}
            >
              <Icon size={16} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab 1: Overall Summary */}
      {activeSubTab === 'overall' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Period Income
              </span>
              <p className="font-numeric mt-2 text-2xl font-bold text-[#059669]">
                {formatBdt(overallReport.totalIncome)}
              </p>
            </GlassCard>
            <GlassCard className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Period Expense
              </span>
              <p className="font-numeric mt-2 text-2xl font-bold text-[#E11D48]">
                {formatBdt(overallReport.totalExpense)}
              </p>
            </GlassCard>
            <GlassCard className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Net Period Delta
              </span>
              <p
                className={cn(
                  'font-numeric mt-2 text-2xl font-bold',
                  overallReport.netPeriodDelta < 0 ? 'text-[#E11D48]' : 'text-[#059669]',
                )}
              >
                {formatSignedBdt(overallReport.netPeriodDelta)}
              </p>
            </GlassCard>
            <GlassCard className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Closing Balance
              </span>
              <p
                className={cn(
                  'font-numeric mt-2 text-2xl font-bold',
                  overallReport.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#0F172A]',
                )}
              >
                {formatSignedBdt(overallReport.closingBalance)}
              </p>
            </GlassCard>
          </div>

          <GlassCard>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Period Cashflow & Closing Trajectory
                </h3>
                <p className="text-xs text-[#475569]">
                  {overallReport.startDate} to {overallReport.endDate}
                </p>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={overallReport.buckets} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={formatCompactBdt} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatSignedBdt(value),
                      name === 'income' ? 'Income' : name === 'expense' ? 'Expense' : 'Closing Balance',
                    ]}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Line
                    type="monotone"
                    dataKey="closingBalance"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard>
            <h3 className="mb-4 text-base font-semibold text-[#0F172A]">
              Monthly Rollover Ledger Table
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-2.5 pr-4">Month</th>
                    <th className="py-2.5 pr-4 text-right">Opening Rollover</th>
                    <th className="py-2.5 pr-4 text-right">Income</th>
                    <th className="py-2.5 pr-4 text-right">Expense</th>
                    <th className="py-2.5 pr-4 text-right">Net Month</th>
                    <th className="py-2.5 pr-4 text-right">Closing Balance</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70">
                  {overallReport.buckets.map((bucket) => (
                    <tr key={bucket.yearMonth} className="hover:bg-white/60">
                      <td className="py-3 pr-4 font-semibold text-[#0F172A]">{bucket.label}</td>
                      <td
                        className={cn(
                          'font-numeric py-3 pr-4 text-right font-medium',
                          bucket.openingRollover < 0
                            ? 'text-[#E11D48]'
                            : bucket.openingRollover > 0
                              ? 'text-[#059669]'
                              : 'text-[#64748B]',
                        )}
                      >
                        {formatSignedBdt(bucket.openingRollover)}
                      </td>
                      <td className="font-numeric py-3 pr-4 text-right font-medium text-[#059669]">
                        {formatBdt(bucket.income)}
                      </td>
                      <td className="font-numeric py-3 pr-4 text-right font-medium text-[#E11D48]">
                        {formatBdt(bucket.expense)}
                      </td>
                      <td
                        className={cn(
                          'font-numeric py-3 pr-4 text-right font-medium',
                          bucket.netPeriod < 0 ? 'text-[#E11D48]' : 'text-[#059669]',
                        )}
                      >
                        {formatSignedBdt(bucket.netPeriod)}
                      </td>
                      <td
                        className={cn(
                          'font-numeric py-3 pr-4 text-right font-bold',
                          bucket.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#0F172A]',
                        )}
                      >
                        {formatSignedBdt(bucket.closingBalance)}
                      </td>
                      <td className="py-3 text-right">
                        <CarryForwardBadge status={bucket.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Tab 2: Source-wise Report */}
      {activeSubTab === 'sources' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Income Sources Breakdown */}
          <GlassCard>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Income Sources</h3>
                <p className="text-xs text-[#475569]">{sourceReport.periodLabel}</p>
              </div>
              <span className="font-numeric text-lg font-bold text-[#059669]">
                {formatBdt(sourceReport.totalIncome)}
              </span>
            </div>

            {sourceReport.incomeSources.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">No income sources defined.</p>
            ) : (
              <div className="space-y-4">
                {sourceReport.incomeSources.map((item) => (
                  <div key={item.sourceId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-[#0F172A]">
                          {item.sourceName}
                        </span>
                        <span className="ml-2 text-xs text-[#64748B]">
                          ({item.entryCount} {item.entryCount === 1 ? 'entry' : 'entries'})
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-numeric text-sm font-semibold text-[#059669]">
                          {formatBdt(item.totalAmount)}
                        </span>
                        <span className="font-numeric ml-2 text-xs text-[#64748B]">
                          {item.sharePercent}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
                      <div
                        className="h-full rounded-full bg-[#10B981] transition-all"
                        style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                      />
                    </div>
                    {item.subCategories && item.subCategories.length > 0 && (
                      <div className="mt-2 grid grid-cols-1 gap-1.5 pl-3 sm:grid-cols-2">
                        {item.subCategories.map((sub) => (
                          <div
                            key={sub.subCategoryId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                          >
                            <span className="truncate font-medium text-[#334155]">
                              {sub.subCategoryName}
                            </span>
                            <span className="font-numeric shrink-0 font-semibold text-[#059669]">
                              {formatBdt(sub.totalAmount)} ({sub.sharePercent}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Expense Sources Breakdown */}
          <GlassCard>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Expense Sources</h3>
                <p className="text-xs text-[#475569]">{sourceReport.periodLabel}</p>
              </div>
              <span className="font-numeric text-lg font-bold text-[#E11D48]">
                {formatBdt(sourceReport.totalExpense)}
              </span>
            </div>

            {sourceReport.expenseSources.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">No expense sources defined.</p>
            ) : (
              <div className="space-y-4">
                {sourceReport.expenseSources.map((item) => (
                  <div key={item.sourceId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-[#0F172A]">
                          {item.sourceName}
                        </span>
                        <span className="ml-2 text-xs text-[#64748B]">
                          ({item.entryCount} {item.entryCount === 1 ? 'entry' : 'entries'})
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-numeric text-sm font-semibold text-[#E11D48]">
                          {formatBdt(item.totalAmount)}
                        </span>
                        <span className="font-numeric ml-2 text-xs text-[#64748B]">
                          {item.sharePercent}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF1F2]">
                      <div
                        className="h-full rounded-full bg-[#E11D48] transition-all"
                        style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                      />
                    </div>
                    {item.subCategories && item.subCategories.length > 0 && (
                      <div className="mt-2 grid grid-cols-1 gap-1.5 pl-3 sm:grid-cols-2">
                        {item.subCategories.map((sub) => (
                          <div
                            key={sub.subCategoryId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                          >
                            <span className="truncate font-medium text-[#334155]">
                              {sub.subCategoryName}
                            </span>
                            <span className="font-numeric shrink-0 font-semibold text-[#E11D48]">
                              {formatBdt(sub.totalAmount)} ({sub.sharePercent}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* Tab 3: Entry-wise Report + CSV Export */}
      {activeSubTab === 'entries' && (
        <GlassCard className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="entry-search-input"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Search Note / Date
                </label>
                <div className="relative">
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="entry-search-input"
                    type="search"
                    value={entrySearch}
                    onChange={(e) => setEntrySearch(e.target.value)}
                    placeholder="Filter by keyword..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="entry-source-filter"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Filter by Source
                </label>
                <select
                  id="entry-source-filter"
                  value={entrySourceId}
                  onChange={(e) => {
                    setEntrySourceId(e.target.value)
                    setEntrySubCategoryId('ALL')
                  }}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="ALL">All Sources</option>
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.name} ({src.kind})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="entry-subcategory-filter"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Sub Category
                </label>
                <select
                  id="entry-subcategory-filter"
                  value={entrySubCategoryId}
                  onChange={(e) => setEntrySubCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="ALL">All Sub-categories</option>
                  {availableSubCategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="entry-type-filter"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Entry Type
                </label>
                <div className="relative">
                  <Funnel
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <select
                    id="entry-type-filter"
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value as TransactionType | 'ALL')}
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A]"
                  >
                    <option value="ALL">All Types</option>
                    <option value="INCOME">Income Only</option>
                    <option value="EXPENSE">Expense Only</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={entryReport.entries.length === 0}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#047857] disabled:opacity-50 active:scale-[0.98]"
            >
              <DownloadSimple size={16} weight="bold" aria-hidden="true" />
              <span>Export CSV ({entryReport.totalCount})</span>
            </button>
          </div>

          {/* Summary Bar */}
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="font-semibold text-[#475569]">
              Matching Entries:{' '}
              <strong className="font-numeric text-[#0F172A]">{entryReport.totalCount}</strong>
            </span>
            <span className="font-semibold text-[#475569]">
              Filtered Income:{' '}
              <strong className="font-numeric text-[#059669]">
                {formatBdt(entryReport.totalIncome)}
              </strong>
            </span>
            <span className="font-semibold text-[#475569]">
              Filtered Expense:{' '}
              <strong className="font-numeric text-[#E11D48]">
                {formatBdt(entryReport.totalExpense)}
              </strong>
            </span>
          </div>

          {entryReport.entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">
                No entries match the current filters
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Try clearing the search query or switching to a wider reporting timeframe.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Sub Category</th>
                    <th className="py-2.5 pr-4">Note</th>
                    <th className="py-2.5 pr-4 text-right">Signed Impact</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70">
                  {entryReport.entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/60">
                      <td className="font-numeric whitespace-nowrap py-3 pr-4 text-xs font-medium text-[#475569]">
                        {formatDisplayDate(entry.date)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            entry.type === 'INCOME'
                              ? 'bg-[#ECFDF5] text-[#065F46]'
                              : 'bg-[#FFF1F2] text-[#BE123C]',
                          )}
                        >
                          {entry.type}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#0F172A]">
                        {entry.sourceName ?? entry.sourceId}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#334155]">
                          {entry.subCategoryName ?? 'General'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[#475569]">{entry.note}</td>
                      <td
                        className={cn(
                          'font-numeric whitespace-nowrap py-3 pr-4 text-right font-semibold',
                          entry.type === 'INCOME' ? 'text-[#059669]' : 'text-[#E11D48]',
                        )}
                      >
                        {formatSignedBdt(entry.type === 'INCOME' ? entry.amount : -entry.amount)}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(entry)}
                            aria-label={`Edit entry ${entry.note}`}
                            className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                          >
                            <PencilSimple size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete entry "${entry.note}" (${formatBdt(entry.amount)})?`,
                                )
                              ) {
                                void onDeleteTransaction(entry.id)
                              }
                            }}
                            disabled={isMutating}
                            aria-label={`Delete entry ${entry.note}`}
                            className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-50"
                          >
                            <Trash size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}
    </div>
  )
}
