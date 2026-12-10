import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, X } from '@phosphor-icons/react'
import type {
  Source,
  SourceInput,
  SubCategory,
  SubCategoryInput,
  Transaction,
  TransactionInput,
  TransactionType,
} from '../../types/hisab'
import { ModalDialog, cn } from '../ui/GlassPrimitives'

interface EntryModalProps {
  isOpen: boolean
  sources: Source[]
  editingTransaction: Transaction | null
  defaultDate: string
  isMutating: boolean
  onClose: () => void
  onCreateSource: (input: SourceInput) => Promise<Source | null>
  onCreateSubCategory: (sourceId: string, input: SubCategoryInput) => Promise<SubCategory | null>
  onSubmit: (input: TransactionInput, editingId?: string) => Promise<boolean>
}

export function EntryModal({
  isOpen,
  sources,
  editingTransaction,
  defaultDate,
  isMutating,
  onClose,
  onCreateSource,
  onCreateSubCategory,
  onSubmit,
}: EntryModalProps) {
  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [sourceId, setSourceId] = useState('')
  const [subCategoryId, setSubCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  // Inline quick-create states
  const [addingSource, setAddingSource] = useState(false)
  const [newSourceName, setNewSourceName] = useState('')
  const [newSourceDesc, setNewSourceDesc] = useState('')
  const [addingSub, setAddingSub] = useState(false)
  const [newSubName, setNewSubName] = useState('')
  const [newSubDesc, setNewSubDesc] = useState('')

  const filteredSources = useMemo(
    () => sources.filter((source) => source.kind === type),
    [sources, type],
  )

  const selectedSource = useMemo(
    () => filteredSources.find((s) => s.id === sourceId) ?? null,
    [filteredSources, sourceId],
  )

  const filteredSubCategories = useMemo(
    () => selectedSource?.subCategories ?? [],
    [selectedSource],
  )

  useEffect(() => {
    if (!isOpen) return
    setFormError(null)
    setAddingSource(false)
    setAddingSub(false)
    setNewSourceName('')
    setNewSourceDesc('')
    setNewSubName('')
    setNewSubDesc('')

    if (editingTransaction) {
      setType(editingTransaction.type)
      setSourceId(editingTransaction.sourceId)
      setSubCategoryId(editingTransaction.subCategoryId ?? '')
      setAmount(String(editingTransaction.amount))
      setDate(editingTransaction.date)
      setNote(editingTransaction.note)
    } else {
      const initialType: TransactionType = 'EXPENSE'
      const matchingSources = sources.filter((s) => s.kind === initialType)
      const firstMatch = matchingSources[0]
      setType(initialType)
      setSourceId(firstMatch?.id ?? '')
      setSubCategoryId(firstMatch?.subCategories?.[0]?.id ?? '')
      setAddingSource(matchingSources.length === 0)
      setAmount('')
      setDate(defaultDate)
      setNote('')
    }
  }, [isOpen, editingTransaction, defaultDate, sources])

  useEffect(() => {
    if (!filteredSources.some((s) => s.id === sourceId)) {
      const nextSource = filteredSources[0]
      setSourceId(nextSource?.id ?? '')
      setSubCategoryId(nextSource?.subCategories?.[0]?.id ?? '')
    }
  }, [filteredSources, sourceId])

  useEffect(() => {
    if (!filteredSubCategories.some((sub) => sub.id === subCategoryId)) {
      setSubCategoryId(filteredSubCategories[0]?.id ?? '')
    }
  }, [filteredSubCategories, subCategoryId])

  const handleQuickCreateSource = async () => {
    if (!newSourceName.trim()) {
      setFormError('Enter a name for the new source category.')
      return
    }
    setFormError(null)
    const created = await onCreateSource({
      name: newSourceName.trim(),
      kind: type,
      description: newSourceDesc.trim(),
    })
    if (created) {
      setSourceId(created.id)
      setSubCategoryId(created.subCategories?.[0]?.id ?? '')
      setAddingSource(false)
      setNewSourceName('')
      setNewSourceDesc('')
    }
  }

  const handleQuickCreateSubCategory = async () => {
    if (!sourceId) {
      setFormError('Select or create a source category before adding a sub-category.')
      return
    }
    if (!newSubName.trim()) {
      setFormError('Enter a name for the new sub-category.')
      return
    }
    setFormError(null)
    const created = await onCreateSubCategory(sourceId, {
      name: newSubName.trim(),
      description: newSubDesc.trim(),
    })
    if (created) {
      setSubCategoryId(created.id)
      setAddingSub(false)
      setNewSubName('')
      setNewSubDesc('')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amount)
    if (!sourceId) {
      setFormError('Create or select a source category for this entry direction first.')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Enter a valid BDT amount greater than 0.')
      return
    }
    if (!date) {
      setFormError('Please select a transaction date.')
      return
    }
    setFormError(null)
    const ok = await onSubmit(
      {
        sourceId,
        subCategoryId: subCategoryId || undefined,
        type,
        amount: parsedAmount,
        date,
        note: note.trim() || 'Ledger entry',
      },
      editingTransaction?.id,
    )
    if (ok) onClose()
  }

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={editingTransaction ? 'Edit Ledger Entry' : 'Add Ledger Entry'}
      subtitle="Record an income or expense entry under a Source Category and Sub Category in BDT (৳)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Entry Direction */}
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#475569]">
            Entry Direction
          </span>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F1F5F9] p-1">
            {(['INCOME', 'EXPENSE'] as const).map((kind) => {
              const active = type === kind
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    setType(kind)
                    setAddingSource(!sources.some((s) => s.kind === kind))
                    setAddingSub(false)
                  }}
                  className={cn(
                    'rounded-lg py-2 text-sm font-semibold transition-all',
                    active && kind === 'INCOME' && 'bg-[#059669] text-white shadow-sm',
                    active && kind === 'EXPENSE' && 'bg-[#E11D48] text-white shadow-sm',
                    !active && 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  {kind === 'INCOME' ? 'Income (+৳)' : 'Expense (-৳)'}
                </button>
              )
            })}
          </div>
        </div>

        {/* Source Category + Inline Quick Add */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="modal-entry-source"
              className="block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Source Category
            </label>
            <button
              type="button"
              onClick={() => setAddingSource((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#ECFDF5]"
            >
              {addingSource ? <X size={12} weight="bold" /> : <Plus size={12} weight="bold" />}
              <span>{addingSource ? 'Close' : 'New Source'}</span>
            </button>
          </div>

          <select
            id="modal-entry-source"
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
          >
            {filteredSources.length === 0 ? (
              <option value="">No {type.toLowerCase()} sources available</option>
            ) : (
              filteredSources.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.name}
                </option>
              ))
            )}
          </select>

          {addingSource && (
            <div className="space-y-2 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#065F46]">
                  Quick Add {type === 'INCOME' ? 'Income' : 'Expense'} Source
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-new-source-name" className="mb-1 block text-[11px] font-semibold text-[#475569]">
                    Source Name
                  </label>
                  <input
                    id="quick-new-source-name"
                    type="text"
                    maxLength={80}
                    value={newSourceName}
                    onChange={(e) => setNewSourceName(e.target.value)}
                    placeholder="e.g. Scholarship or Medical"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-new-source-desc" className="mb-1 block text-[11px] font-semibold text-[#475569]">
                    Description (Optional)
                  </label>
                  <input
                    id="quick-new-source-desc"
                    type="text"
                    maxLength={140}
                    value={newSourceDesc}
                    onChange={(e) => setNewSourceDesc(e.target.value)}
                    placeholder="Short category note"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingSource(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#475569] hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleQuickCreateSource()}
                  className="rounded-lg bg-[#059669] px-3 py-1 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                >
                  Save Source
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sub Category + Inline Quick Add */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="modal-entry-subcategory"
              className="block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Sub Category
            </label>
            <button
              type="button"
              disabled={!sourceId}
              onClick={() => setAddingSub((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#ECFDF5] disabled:opacity-40"
            >
              {addingSub ? <X size={12} weight="bold" /> : <Plus size={12} weight="bold" />}
              <span>{addingSub ? 'Close' : 'New Sub-category'}</span>
            </button>
          </div>

          <select
            id="modal-entry-subcategory"
            value={subCategoryId}
            onChange={(e) => setSubCategoryId(e.target.value)}
            disabled={!sourceId || filteredSubCategories.length === 0}
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
          >
            {filteredSubCategories.length === 0 ? (
              <option value="">General</option>
            ) : (
              filteredSubCategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))
            )}
          </select>

          {addingSub && selectedSource && (
            <div className="space-y-2 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-3">
              <span className="block text-xs font-semibold text-[#0F172A]">
                Quick Add Sub-category under {selectedSource.name}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-new-sub-name" className="mb-1 block text-[11px] font-semibold text-[#475569]">
                    Sub-category Name
                  </label>
                  <input
                    id="quick-new-sub-name"
                    type="text"
                    maxLength={80}
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    placeholder="e.g. Snacks & Tea"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-new-sub-desc" className="mb-1 block text-[11px] font-semibold text-[#475569]">
                    Description (Optional)
                  </label>
                  <input
                    id="quick-new-sub-desc"
                    type="text"
                    maxLength={140}
                    value={newSubDesc}
                    onChange={(e) => setNewSubDesc(e.target.value)}
                    placeholder="Short sub-category note"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingSub(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#475569] hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleQuickCreateSubCategory()}
                  className="rounded-lg bg-[#059669] px-3 py-1 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                >
                  Save Sub-category
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="modal-entry-amount"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Amount (BDT ৳)
            </label>
            <input
              id="modal-entry-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 4500"
              className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div>
            <label
              htmlFor="modal-entry-date"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
            >
              Entry Date
            </label>
            <input
              id="modal-entry-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="font-numeric w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>
        </div>

        {/* Note */}
        <div>
          <label
            htmlFor="modal-entry-note"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
          >
            Note / Description
          </label>
          <input
            id="modal-entry-note"
            type="text"
            maxLength={140}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. December freelance invoice or bazar"
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
          />
        </div>

        {formError && (
          <p role="alert" className="rounded-xl bg-[#FFF1F2] px-3 py-2 text-xs font-medium text-[#BE123C]">
            {formError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isMutating || filteredSources.length === 0}
            className={cn(
              'rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50',
              type === 'INCOME'
                ? 'bg-[#059669] hover:bg-[#047857]'
                : 'bg-[#E11D48] hover:bg-[#BE123C]',
            )}
          >
            {editingTransaction ? 'Save Changes' : 'Record Entry'}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
