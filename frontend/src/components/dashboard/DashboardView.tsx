import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  Equals,
  Minus,
  PencilSimple,
  Plus,
  Scales,
  Trash,
  Wallet,
} from '@phosphor-icons/react'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatBdt, formatCompactBdt, formatDisplayDate, formatSignedBdt } from '../../lib/currency'
import { computeEntryReport, computeOverallReport, computeSourceReport } from '../../lib/rollover'
import type {
  Source,
  Transaction,
  TransactionInput,
  TransactionType,
} from '../../types/hisab'
import { CarryForwardBadge, GlassCard, cn } from '../ui/GlassPrimitives'

interface DashboardViewProps {
  sources: Source[]
  transactions: Transaction[]
  selectedYear: number
  selectedMonth: number
  onSelectYearMonth: (year: number, month: number) => void
  isMutating: boolean
  onQuickAdd: (input: TransactionInput) => Promise<boolean>
  onEditTransaction: (tx: Transaction) => void
  onDeleteTransaction: (id: string) => Promise<boolean>
  onOpenAddEntry: () => void
  onNavigateSources: () => void
  onNavigateReports: () => void
}

const EXPENSE_DONUT_COLORS = ['#E11D48', '#F43F5E', '#D97706', '#64748B', '#0F172A']
const INCOME_DONUT_COLORS = ['#059669', '#10B981', '#34D399', '#0D9488', '#475569']

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function DashboardView({
  sources,
  transactions,
  selectedYear,
  selectedMonth,
  onSelectYearMonth,
  isMutating,
  onQuickAdd,
  onEditTransaction,
  onDeleteTransaction,
  onOpenAddEntry,
  onNavigateSources,
  onNavigateReports,
}: DashboardViewProps) {
  const [quickType, setQuickType] = useState<TransactionType>('EXPENSE')
  const [quickSourceId, setQuickSourceId] = useState('')
  const [quickSubCategoryId, setQuickSubCategoryId] = useState('')
  const [quickAmount, setQuickAmount] = useState('')
  const [quickDate, setQuickDate] = useState(
    `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-20`,
  )
  const [quickNote, setQuickNote] = useState('')
  const [quickError, setQuickError] = useState<string | null>(null)
  const [breakdownKind, setBreakdownKind] = useState<'EXPENSE' | 'INCOME'>('EXPENSE')

  const quickMonthChips = useMemo(() => {
    const startMonth = selectedMonth <= 6 ? 1 : 7
    return Array.from({ length: 6 }, (_, idx) => {
      const m = startMonth + idx
      return { year: selectedYear, month: m, label: MONTH_SHORT_NAMES[m - 1] }
    })
  }, [selectedYear, selectedMonth])

  const quickSources = useMemo(
    () => sources.filter((source) => source.kind === quickType),
    [sources, quickType],
  )

  const quickSubCategories = useMemo(
    () => quickSources.find((s) => s.id === quickSourceId)?.subCategories ?? [],
    [quickSources, quickSourceId],
  )

  useEffect(() => {
    if (!quickSources.some((s) => s.id === quickSourceId)) {
      const next = quickSources[0]
      setQuickSourceId(next?.id ?? '')
      setQuickSubCategoryId(next?.subCategories?.[0]?.id ?? '')
    }
  }, [quickSources, quickSourceId])

  useEffect(() => {
    if (!quickSubCategories.some((sub) => sub.id === quickSubCategoryId)) {
      setQuickSubCategoryId(quickSubCategories[0]?.id ?? '')
    }
  }, [quickSubCategories, quickSubCategoryId])

  useEffect(() => {
    const ym = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`
    if (!quickDate.startsWith(ym)) {
      setQuickDate(`${ym}-20`)
    }
  }, [selectedYear, selectedMonth, quickDate])

  const monthReport = useMemo(
    () =>
      computeOverallReport(transactions, {
        periodType: 'MONTHLY',
        year: selectedYear,
        month: selectedMonth,
        halfYearMode: 'CALENDAR_HALF',
        includeRollover: true,
      }),
    [transactions, selectedYear, selectedMonth],
  )

  const rolling6MReport = useMemo(
    () =>
      computeOverallReport(transactions, {
        periodType: 'HALF_YEARLY',
        year: selectedYear,
        month: selectedMonth,
        halfYearMode: 'ROLLING',
        includeRollover: true,
      }),
    [transactions, selectedYear, selectedMonth],
  )

  const sourceReport = useMemo(
    () =>
      computeSourceReport(sources, transactions, {
        periodType: 'MONTHLY',
        year: selectedYear,
        month: selectedMonth,
        halfYearMode: 'CALENDAR_HALF',
        includeRollover: true,
      }),
    [sources, transactions, selectedYear, selectedMonth],
  )

  const recentEntriesReport = useMemo(
    () =>
      computeEntryReport(sources, transactions, {
        periodType: 'MONTHLY',
        year: selectedYear,
        month: selectedMonth,
        halfYearMode: 'CALENDAR_HALF',
        includeRollover: true,
      }),
    [sources, transactions, selectedYear, selectedMonth],
  )

  const activeSourceItems =
    breakdownKind === 'EXPENSE'
      ? sourceReport.expenseSources.filter((item) => item.totalAmount > 0)
      : sourceReport.incomeSources.filter((item) => item.totalAmount > 0)

  const donutColors = breakdownKind === 'EXPENSE' ? EXPENSE_DONUT_COLORS : INCOME_DONUT_COLORS

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const amountNum = Number(quickAmount)
    if (!quickSourceId) {
      setQuickError('Select or create a source first.')
      return
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setQuickError('Enter a valid amount > ৳0.')
      return
    }
    if (!quickDate) {
      setQuickError('Pick a date.')
      return
    }
    setQuickError(null)
    const ok = await onQuickAdd({
      sourceId: quickSourceId,
      subCategoryId: quickSubCategoryId || undefined,
      type: quickType,
      amount: amountNum,
      date: quickDate,
      note: quickNote.trim() || 'Quick entry',
    })
    if (ok) {
      setQuickAmount('')
      setQuickNote('')
    }
  }

  return (
    <div className="space-y-6">
      {/* Month Context Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            {monthReport.periodLabel} Ledger
          </h1>
          <p className="mt-0.5 text-sm text-[#475569]">
            Automatic chronological carry-forward across surplus (উদ্বৃত্ত) and deficit (ঘাটতি) months.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={`Quick ${selectedYear} month selector`}
            className="inline-flex items-center gap-1 rounded-2xl border border-[#E2E8F0] bg-white/80 p-1 backdrop-blur-sm"
          >
            {quickMonthChips.map((chip) => {
              const active = selectedYear === chip.year && selectedMonth === chip.month
              return (
                <button
                  key={`${chip.year}-${chip.month}`}
                  type="button"
                  onClick={() => onSelectYearMonth(chip.year, chip.month)}
                  className={cn(
                    'rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-[#059669] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
                  )}
                >
                  {chip.label}
                </button>
              )
            })}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E2E8F0] bg-white/85 px-3 py-1.5">
            <CalendarBlank size={15} className="text-[#475569]" aria-hidden="true" />
            <label htmlFor="dash-month-picker" className="sr-only">
              Select ledger month
            </label>
            <input
              id="dash-month-picker"
              type="month"
              value={`${selectedYear}-${String(selectedMonth).padStart(2, '0')}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number)
                if (y && m) onSelectYearMonth(y, m)
              }}
              className="font-numeric bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Asymmetric Executive Hero Card (65% / 35% split on desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="relative overflow-hidden lg:col-span-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#DCFCE7]/70 blur-3xl"
          />

          <div className="relative flex h-full flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                  Net Available Closing Balance
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <span
                    className={cn(
                      'font-numeric text-4xl font-bold tracking-tight sm:text-[42px]',
                      monthReport.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#0F172A]',
                    )}
                  >
                    {formatBdt(monthReport.closingBalance, { showDecimals: true })}
                  </span>
                  <CarryForwardBadge status={monthReport.carryForwardStatus} />
                </div>
                <p className="mt-2 max-w-xl text-sm text-[#475569]">
                  {monthReport.closingBalance >= 0
                    ? `Closing balance carries ${formatSignedBdt(monthReport.closingBalance)} forward into next month as opening surplus.`
                    : `Closing deficit of ${formatSignedBdt(monthReport.closingBalance)} carries forward to offset next month's income.`}
                </p>
              </div>

              <button
                type="button"
                onClick={onNavigateReports}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#ECFDF5]"
              >
                <span>Open Multi-Period Reports</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>

            {/* Step-by-Step Rollover Waterfall Equation */}
            <div className="glass-panel-ash rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                  Carry-Forward Equation · {monthReport.periodLabel}
                </span>
                <span className="font-numeric text-xs font-medium text-[#64748B]">
                  (Opening + Income) − Expense = Closing
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-7 sm:items-center">
                <div className="rounded-xl border border-white/90 bg-white/90 px-3 py-2.5 sm:col-span-2">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Opening Rollover
                  </span>
                  <span
                    className={cn(
                      'font-numeric mt-0.5 block text-base font-semibold',
                      monthReport.openingCarryForward > 0
                        ? 'text-[#059669]'
                        : monthReport.openingCarryForward < 0
                          ? 'text-[#E11D48]'
                          : 'text-[#0F172A]',
                    )}
                  >
                    {formatSignedBdt(monthReport.openingCarryForward)}
                  </span>
                </div>

                <div className="hidden justify-center text-[#64748B] sm:flex">
                  <Plus size={16} weight="bold" aria-hidden="true" />
                </div>

                <div className="rounded-xl border border-[#A7F3D0]/80 bg-[#ECFDF5]/90 px-3 py-2.5 sm:col-span-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#065F46]">
                    Income
                  </span>
                  <span className="font-numeric mt-0.5 block text-base font-semibold text-[#059669]">
                    {formatBdt(monthReport.totalIncome)}
                  </span>
                </div>

                <div className="hidden justify-center text-[#64748B] sm:flex">
                  <Minus size={16} weight="bold" aria-hidden="true" />
                </div>

                <div className="rounded-xl border border-[#FECDD3]/80 bg-[#FFF1F2]/90 px-3 py-2.5 sm:col-span-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#BE123C]">
                    Expense
                  </span>
                  <span className="font-numeric mt-0.5 block text-base font-semibold text-[#E11D48]">
                    {formatBdt(monthReport.totalExpense)}
                  </span>
                </div>

                <div className="hidden justify-center text-[#64748B] sm:flex">
                  <Equals size={16} weight="bold" aria-hidden="true" />
                </div>

                <div
                  className={cn(
                    'rounded-xl border px-3 py-2.5 sm:col-span-1',
                    monthReport.closingBalance < 0
                      ? 'border-[#FECDD3] bg-[#FFF1F2]'
                      : 'border-[#A7F3D0] bg-[#ECFDF5]',
                  )}
                >
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                    Closing
                  </span>
                  <span
                    className={cn(
                      'font-numeric mt-0.5 block text-base font-bold',
                      monthReport.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#059669]',
                    )}
                  >
                    {formatSignedBdt(monthReport.closingBalance)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Quick Add Entry Panel (35% Right) */}
        <GlassCard className="lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Quick Add Entry</h2>
              <p className="text-xs text-[#475569]">Post directly to {monthReport.periodLabel}</p>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1">
              {(['INCOME', 'EXPENSE'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setQuickType(kind)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                    quickType === kind && kind === 'INCOME' && 'bg-[#059669] text-white',
                    quickType === kind && kind === 'EXPENSE' && 'bg-[#E11D48] text-white',
                    quickType !== kind && 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  {kind === 'INCOME' ? 'Income' : 'Expense'}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleQuickSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quick-source"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Source
                </label>
                <select
                  id="quick-source"
                  value={quickSourceId}
                  onChange={(e) => setQuickSourceId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  {quickSources.length === 0 ? (
                    <option value="">No sources available</option>
                  ) : (
                    quickSources.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="quick-subcategory"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Sub Category
                </label>
                <select
                  id="quick-subcategory"
                  value={quickSubCategoryId}
                  onChange={(e) => setQuickSubCategoryId(e.target.value)}
                  disabled={quickSubCategories.length === 0}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-[#F8FAFC]"
                >
                  {quickSubCategories.length === 0 ? (
                    <option value="">General</option>
                  ) : (
                    quickSubCategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quick-amount"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Amount (৳)
                </label>
                <input
                  id="quick-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  placeholder="2500"
                  className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </div>

              <div>
                <label
                  htmlFor="quick-date"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                >
                  Date
                </label>
                <input
                  id="quick-date"
                  type="date"
                  value={quickDate}
                  onChange={(e) => setQuickDate(e.target.value)}
                  className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-note"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
              >
                Note
              </label>
              <input
                id="quick-note"
                type="text"
                maxLength={120}
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="e.g. Weekly bazar or tuition"
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>

            {quickError && (
              <p role="alert" className="rounded-xl bg-[#FFF1F2] px-3 py-1.5 text-xs font-medium text-[#BE123C]">
                {quickError}
              </p>
            )}

            {quickSources.length === 0 ? (
              <div className="space-y-2 pt-1">
                <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#475569]">
                  No {quickType.toLowerCase()} source categories yet. Create one directly in the entry modal or Sources tab.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddEntry}
                  className={cn(
                    'inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors active:scale-[0.98]',
                    quickType === 'INCOME'
                      ? 'bg-[#059669] hover:bg-[#047857]'
                      : 'bg-[#E11D48] hover:bg-[#BE123C]',
                  )}
                >
                  <Plus size={16} weight="bold" aria-hidden="true" />
                  <span>Create Source &amp; Add Entry</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={isMutating}
                className={cn(
                  'inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 active:scale-[0.98]',
                  quickType === 'INCOME'
                    ? 'bg-[#059669] hover:bg-[#047857]'
                    : 'bg-[#E11D48] hover:bg-[#BE123C]',
                )}
              >
                <Plus size={16} weight="bold" aria-hidden="true" />
                <span>Record {quickType === 'INCOME' ? 'Income' : 'Expense'}</span>
              </button>
            )}
          </form>
        </GlassCard>
      </div>

      {/* 4 KPI Glass Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Current Closing Balance
              </p>
              <p
                className={cn(
                  'font-numeric mt-2 text-2xl font-bold',
                  monthReport.closingBalance < 0 ? 'text-[#E11D48]' : 'text-[#0F172A]',
                )}
              >
                {formatBdt(monthReport.closingBalance)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <Wallet size={20} weight="duotone" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            Net month delta:{' '}
            <span
              className={cn(
                'font-numeric font-semibold',
                monthReport.netPeriodDelta < 0 ? 'text-[#E11D48]' : 'text-[#059669]',
              )}
            >
              {formatSignedBdt(monthReport.netPeriodDelta)}
            </span>
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Selected Month Income
              </p>
              <p className="font-numeric mt-2 text-2xl font-bold text-[#059669]">
                {formatBdt(monthReport.totalIncome)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <ArrowDownLeft size={20} weight="bold" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            Across {sourceReport.incomeSources.filter((s) => s.entryCount > 0).length} active income sources
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Selected Month Expense
              </p>
              <p className="font-numeric mt-2 text-2xl font-bold text-[#E11D48]">
                {formatBdt(monthReport.totalExpense)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#E11D48]">
              <ArrowUpRight size={20} weight="bold" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            Across {sourceReport.expenseSources.filter((s) => s.entryCount > 0).length} active expense sources
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Opening Carry-Forward
              </p>
              <p
                className={cn(
                  'font-numeric mt-2 text-2xl font-bold',
                  monthReport.openingCarryForward < 0
                    ? 'text-[#E11D48]'
                    : monthReport.openingCarryForward > 0
                      ? 'text-[#059669]'
                      : 'text-[#0F172A]',
                )}
              >
                {formatSignedBdt(monthReport.openingCarryForward)}
              </p>
            </div>
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-xl',
                monthReport.openingCarryForward < 0
                  ? 'bg-[#FFF1F2] text-[#E11D48]'
                  : 'bg-[#ECFDF5] text-[#059669]',
              )}
            >
              <Scales size={20} weight="duotone" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            {monthReport.openingCarryForward > 0
              ? 'Prior surplus (উদ্বৃত্ত) carried in'
              : monthReport.openingCarryForward < 0
                ? 'Prior deficit (ঘাটতি) carried in'
                : 'No prior balance carried in'}
          </p>
        </GlassCard>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Income vs Expense & Carry-Forward Trajectory */}
        <GlassCard className="lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Cashflow & Carry-Forward Trajectory
              </h2>
              <p className="text-xs text-[#475569]">
                {rolling6MReport.periodLabel} · Income, Expense & Cumulative Closing Balance
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#E11D48]" />
                Expense
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                Closing
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rolling6MReport.buckets} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactBdt}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatSignedBdt(value),
                    name === 'income'
                      ? 'Income'
                      : name === 'expense'
                        ? 'Expense'
                        : 'Closing Balance',
                  ]}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    boxShadow: '0 10px 25px -10px rgba(15,23,42,0.16)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expense" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Line
                  type="monotone"
                  dataKey="closingBalance"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Top Sources Breakdown Donut */}
        <GlassCard className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Top Sources Share</h2>
              <p className="text-xs text-[#475569]">{monthReport.periodLabel}</p>
            </div>
            <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1">
              {(['EXPENSE', 'INCOME'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setBreakdownKind(kind)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                    breakdownKind === kind
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  {kind === 'EXPENSE' ? 'Expense' : 'Income'}
                </button>
              ))}
            </div>
          </div>

          {activeSourceItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-6 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">
                No {breakdownKind.toLowerCase()} entries this month
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add an entry from the Quick Add panel to inspect source proportions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeSourceItems}
                      dataKey="totalAmount"
                      nameKey="sourceName"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {activeSourceItems.map((entry, index) => (
                        <Cell
                          key={entry.sourceId}
                          fill={donutColors[index % donutColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatBdt(value)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="space-y-2.5">
                {activeSourceItems.map((item, index) => (
                  <li key={item.sourceId} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: donutColors[index % donutColors.length] }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium text-[#0F172A]">{item.sourceName}</span>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-numeric font-semibold text-[#0F172A]">
                        {formatBdt(item.totalAmount)}
                      </span>
                      <span className="font-numeric ml-1.5 text-[#64748B]">
                        {item.sharePercent}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Recent Entries List */}
      <GlassCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {monthReport.periodLabel} Entries
            </h2>
            <p className="text-xs text-[#475569]">
              {recentEntriesReport.totalCount} recorded transactions contributing to this month's balance
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateSources}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9]"
          >
            <span>Manage Sources & All Entries</span>
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>

        {recentEntriesReport.entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No entries in {monthReport.periodLabel}</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Use Quick Add Entry above to record your first income or expense for this month.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Source &amp; Sub-category</th>
                  <th className="py-2.5 pr-4">Note</th>
                  <th className="py-2.5 pr-4 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/70">
                {recentEntriesReport.entries.slice(0, 8).map((entry) => (
                  <tr key={entry.id} className="transition-colors hover:bg-white/60">
                    <td className="font-numeric whitespace-nowrap py-3 pr-4 text-xs font-medium text-[#475569]">
                      {formatDisplayDate(entry.date)}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                            entry.type === 'INCOME'
                              ? 'bg-[#ECFDF5] text-[#065F46]'
                              : 'bg-[#FFF1F2] text-[#BE123C]',
                          )}
                        >
                          {entry.sourceName}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                          {entry.subCategoryName ?? 'General'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-sm text-[#0F172A]">{entry.note}</td>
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
                          <PencilSimple size={16} />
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
                          <Trash size={16} />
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
    </div>
  )
}
