import { useMemo, useState, type FormEvent } from 'react'
import {
  CaretDown,
  CaretRight,
  FolderPlus,
  PencilSimple,
  Plus,
  Trash,
  Wallet,
} from '@phosphor-icons/react'
import { formatBdt, formatDisplayDate, formatSignedBdt } from '../../lib/currency'
import type {
  Source,
  SourceInput,
  SourceKind,
  Transaction,
  TransactionInput,
} from '../../types/hisab'
import { GlassCard, ModalDialog, cn } from '../ui/GlassPrimitives'

interface SourcesEntriesViewProps {
  sources: Source[]
  transactions: Transaction[]
  defaultDate: string
  isMutating: boolean
  onCreateSource: (input: SourceInput) => Promise<boolean>
  onUpdateSource: (id: string, input: SourceInput) => Promise<boolean>
  onDeleteSource: (id: string) => Promise<boolean>
  onAddTransaction: (input: TransactionInput) => Promise<boolean>
  onEditTransaction: (tx: Transaction) => void
  onDeleteTransaction: (id: string) => Promise<boolean>
}

export function SourcesEntriesView({
  sources,
  transactions,
  defaultDate,
  isMutating,
  onCreateSource,
  onUpdateSource,
  onDeleteSource,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: SourcesEntriesViewProps) {
  const [kindFilter, setKindFilter] = useState<'ALL' | SourceKind>('ALL')
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(sources[0]?.id ?? null)

  // Source modal state
  const [sourceModalOpen, setSourceModalOpen] = useState(false)
  const [editingSource, setEditingSource] = useState<Source | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [sourceKind, setSourceKind] = useState<SourceKind>('INCOME')
  const [sourceDesc, setSourceDesc] = useState('')
  const [sourceError, setSourceError] = useState<string | null>(null)

  // Inline entry add form per expanded source
  const [entryDate, setEntryDate] = useState(defaultDate)
  const [entryAmount, setEntryAmount] = useState('')
  const [entryNote, setEntryNote] = useState('')
  const [entryError, setEntryError] = useState<string | null>(null)

  const aggregated = useMemo(() => {
    const incomeTotal = transactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0)
    const expenseTotal = transactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0)

    return sources.map((source) => {
      const items = transactions
        .filter((t) => t.sourceId === source.id)
        .sort((a, b) => b.date.localeCompare(a.date))
      const total = items.reduce((sum, t) => sum + t.amount, 0)
      const kindTotal = source.kind === 'INCOME' ? incomeTotal : expenseTotal
      const sharePercent = kindTotal > 0 ? Math.round((total / kindTotal) * 1000) / 10 : 0

      return {
        source,
        entries: items,
        total,
        sharePercent,
      }
    })
  }, [sources, transactions])

  const visibleSources = useMemo(
    () =>
      aggregated.filter((item) =>
        kindFilter === 'ALL' ? true : item.source.kind === kindFilter,
      ),
    [aggregated, kindFilter],
  )

  const openCreateSource = () => {
    setEditingSource(null)
    setSourceName('')
    setSourceKind(kindFilter === 'EXPENSE' ? 'EXPENSE' : 'INCOME')
    setSourceDesc('')
    setSourceError(null)
    setSourceModalOpen(true)
  }

  const openEditSource = (source: Source) => {
    setEditingSource(source)
    setSourceName(source.name)
    setSourceKind(source.kind)
    setSourceDesc(source.description)
    setSourceError(null)
    setSourceModalOpen(true)
  }

  const handleSourceSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!sourceName.trim()) {
      setSourceError('Please provide a clear source name.')
      return
    }
    setSourceError(null)
    const payload: SourceInput = {
      name: sourceName.trim(),
      kind: sourceKind,
      description: sourceDesc.trim(),
    }
    const ok = editingSource
      ? await onUpdateSource(editingSource.id, payload)
      : await onCreateSource(payload)
    if (ok) setSourceModalOpen(false)
  }

  const handleInlineAddEntry = async (e: FormEvent, source: Source) => {
    e.preventDefault()
    const amountNum = Number(entryAmount)
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setEntryError('Enter an amount greater than ৳0.')
      return
    }
    if (!entryDate) {
      setEntryError('Select a date.')
      return
    }
    setEntryError(null)
    const ok = await onAddTransaction({
      sourceId: source.id,
      type: source.kind,
      amount: amountNum,
      date: entryDate,
      note: entryNote.trim() || `${source.name} entry`,
    })
    if (ok) {
      setEntryAmount('')
      setEntryNote('')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Sources & Entries
          </h1>
          <p className="mt-0.5 text-sm text-[#475569]">
            Organize income and expense sources, inspect aggregated entries, and post new BDT items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter sources by kind"
            className="inline-flex rounded-2xl border border-[#E2E8F0] bg-white/85 p-1"
          >
            {(['ALL', 'INCOME', 'EXPENSE'] as const).map((kind) => {
              const active = kindFilter === kind
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setKindFilter(kind)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    active && kind === 'INCOME' && 'bg-[#059669] text-white',
                    active && kind === 'EXPENSE' && 'bg-[#E11D48] text-white',
                    active && kind === 'ALL' && 'bg-[#0F172A] text-white',
                    !active && 'text-[#475569] hover:bg-[#F1F5F9]',
                  )}
                >
                  {kind === 'ALL' ? 'All Sources' : kind === 'INCOME' ? 'Income Sources' : 'Expense Sources'}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={openCreateSource}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-700/20 transition-colors hover:bg-[#047857] active:scale-[0.98]"
          >
            <FolderPlus size={17} weight="bold" aria-hidden="true" />
            <span>New Source</span>
          </button>
        </div>
      </div>

      {/* Sources Accordion Grid */}
      {visibleSources.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
            <Wallet size={24} weight="duotone" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No sources found</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Create an income or expense source to start aggregating entries.
          </p>
          <button
            type="button"
            onClick={openCreateSource}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
          >
            <Plus size={16} weight="bold" />
            <span>Create Source</span>
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {visibleSources.map(({ source, entries, total, sharePercent }) => {
            const isExpanded = expandedSourceId === source.id
            const isIncome = source.kind === 'INCOME'

            return (
              <GlassCard key={source.id} className="p-0 overflow-hidden">
                {/* Source Summary Header */}
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedSourceId(isExpanded ? null : source.id)}
                    aria-expanded={isExpanded}
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#475569]">
                      {isExpanded ? <CaretDown size={16} weight="bold" /> : <CaretRight size={16} weight="bold" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-[#0F172A]">{source.name}</h2>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                            isIncome
                              ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                              : 'border border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]',
                          )}
                        >
                          {source.kind}
                        </span>
                        <span className="font-numeric text-xs font-medium text-[#64748B]">
                          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                        </span>
                      </div>
                      {source.description && (
                        <p className="mt-1 text-sm text-[#475569]">{source.description}</p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <span
                        className={cn(
                          'font-numeric block text-xl font-bold',
                          isIncome ? 'text-[#059669]' : 'text-[#E11D48]',
                        )}
                      >
                        {formatBdt(total)}
                      </span>
                      <span className="font-numeric text-xs text-[#64748B]">
                        {sharePercent}% of all {isIncome ? 'income' : 'expenses'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditSource(source)}
                        aria-label={`Edit source ${source.name}`}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                      >
                        <PencilSimple size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            entries.length === 0 ||
                            window.confirm(
                              `Delete "${source.name}" and its ${entries.length} recorded entries?`,
                            )
                          ) {
                            void onDeleteSource(source.id)
                          }
                        }}
                        disabled={isMutating}
                        aria-label={`Delete source ${source.name}`}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-[#475569] transition-colors hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-50"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Source Entries + Inline Add Form */}
                {isExpanded && (
                  <div className="border-t border-[#E2E8F0]/90 bg-[#F8FAFC]/75 p-5 space-y-5">
                    <form
                      onSubmit={(e) => void handleInlineAddEntry(e, source)}
                      className="rounded-2xl border border-[#E2E8F0] bg-white/90 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                          Add Entry to {source.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-3">
                          <label
                            htmlFor={`inline-date-${source.id}`}
                            className="mb-1 block text-xs font-semibold text-[#475569]"
                          >
                            Date
                          </label>
                          <input
                            id={`inline-date-${source.id}`}
                            type="date"
                            required
                            value={entryDate}
                            onChange={(e) => setEntryDate(e.target.value)}
                            className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label
                            htmlFor={`inline-amount-${source.id}`}
                            className="mb-1 block text-xs font-semibold text-[#475569]"
                          >
                            Amount (BDT ৳)
                          </label>
                          <input
                            id={`inline-amount-${source.id}`}
                            type="number"
                            min="1"
                            step="0.01"
                            required
                            value={entryAmount}
                            onChange={(e) => setEntryAmount(e.target.value)}
                            placeholder="e.g. 5000"
                            className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`inline-note-${source.id}`}
                            className="mb-1 block text-xs font-semibold text-[#475569]"
                          >
                            Note
                          </label>
                          <input
                            id={`inline-note-${source.id}`}
                            type="text"
                            maxLength={140}
                            value={entryNote}
                            onChange={(e) => setEntryNote(e.target.value)}
                            placeholder="Short description"
                            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <button
                            type="submit"
                            disabled={isMutating}
                            className={cn(
                              'inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50',
                              isIncome
                                ? 'bg-[#059669] hover:bg-[#047857]'
                                : 'bg-[#E11D48] hover:bg-[#BE123C]',
                            )}
                          >
                            <Plus size={15} weight="bold" aria-hidden="true" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>

                      {entryError && (
                        <p role="alert" className="mt-2 text-xs font-medium text-[#BE123C]">
                          {entryError}
                        </p>
                      )}
                    </form>

                    {entries.length === 0 ? (
                      <p className="py-4 text-center text-sm text-[#64748B]">
                        No entries recorded under {source.name} yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white/90">
                        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                              <th className="px-4 py-2.5">Date</th>
                              <th className="px-4 py-2.5">Note</th>
                              <th className="px-4 py-2.5 text-right">Amount</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0]/70">
                            {entries.map((entry) => (
                              <tr key={entry.id} className="hover:bg-[#F8FAFC]">
                                <td className="font-numeric whitespace-nowrap px-4 py-2.5 text-xs font-medium text-[#475569]">
                                  {formatDisplayDate(entry.date)}
                                </td>
                                <td className="px-4 py-2.5 text-[#0F172A]">{entry.note}</td>
                                <td
                                  className={cn(
                                    'font-numeric whitespace-nowrap px-4 py-2.5 text-right font-semibold',
                                    isIncome ? 'text-[#059669]' : 'text-[#E11D48]',
                                  )}
                                >
                                  {formatSignedBdt(isIncome ? entry.amount : -entry.amount)}
                                </td>
                                <td className="whitespace-nowrap px-4 py-2.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => onEditTransaction(entry)}
                                      aria-label={`Edit ${entry.note}`}
                                      className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                                    >
                                      <PencilSimple size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void onDeleteTransaction(entry.id)
                                      }}
                                      disabled={isMutating}
                                      aria-label={`Delete ${entry.note}`}
                                      className="rounded-lg p-1.5 text-[#475569] hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-50"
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
                  </div>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      {/* Create / Edit Source Modal */}
      <ModalDialog
        isOpen={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        title={editingSource ? 'Edit Source' : 'Create Financial Source'}
        subtitle="Sources aggregate individual income or expense entries cleanly."
      >
        <form onSubmit={handleSourceSubmit} className="space-y-4">
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Source Classification
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F1F5F9] p-1">
              {(['INCOME', 'EXPENSE'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setSourceKind(kind)}
                  className={cn(
                    'rounded-lg py-2 text-sm font-semibold transition-colors',
                    sourceKind === kind && kind === 'INCOME' && 'bg-[#059669] text-white',
                    sourceKind === kind && kind === 'EXPENSE' && 'bg-[#E11D48] text-white',
                    sourceKind !== kind && 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  {kind === 'INCOME' ? 'Income Source' : 'Expense Source'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="source-name-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Source Name
            </label>
            <input
              id="source-name-input"
              type="text"
              required
              maxLength={80}
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="e.g. Scholarship Grant or Healthcare"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div>
            <label
              htmlFor="source-desc-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Description
            </label>
            <input
              id="source-desc-input"
              type="text"
              maxLength={160}
              value={sourceDesc}
              onChange={(e) => setSourceDesc(e.target.value)}
              placeholder="Optional summary of what belongs in this source"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          {sourceError && (
            <p role="alert" className="rounded-xl bg-[#FFF1F2] px-3 py-2 text-xs font-medium text-[#BE123C]">
              {sourceError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSourceModalOpen(false)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isMutating}
              className="rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
            >
              {editingSource ? 'Update Source' : 'Create Source'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
