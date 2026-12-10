import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Source, Transaction, TransactionInput, TransactionType } from '../../types/hisab'
import { ModalDialog, cn } from '../ui/GlassPrimitives'

interface EntryModalProps {
  isOpen: boolean
  sources: Source[]
  editingTransaction: Transaction | null
  defaultDate: string
  isMutating: boolean
  onClose: () => void
  onSubmit: (input: TransactionInput, editingId?: string) => Promise<boolean>
}

export function EntryModal({
  isOpen,
  sources,
  editingTransaction,
  defaultDate,
  isMutating,
  onClose,
  onSubmit,
}: EntryModalProps) {
  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [sourceId, setSourceId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const filteredSources = useMemo(
    () => sources.filter((source) => source.kind === type),
    [sources, type],
  )

  useEffect(() => {
    if (!isOpen) return
    setFormError(null)
    if (editingTransaction) {
      setType(editingTransaction.type)
      setSourceId(editingTransaction.sourceId)
      setAmount(String(editingTransaction.amount))
      setDate(editingTransaction.date)
      setNote(editingTransaction.note)
    } else {
      const initialType: TransactionType = 'EXPENSE'
      const firstMatch = sources.find((s) => s.kind === initialType)
      setType(initialType)
      setSourceId(firstMatch?.id ?? '')
      setAmount('')
      setDate(defaultDate)
      setNote('')
    }
  }, [isOpen, editingTransaction, sources, defaultDate])

  useEffect(() => {
    if (!filteredSources.some((s) => s.id === sourceId)) {
      setSourceId(filteredSources[0]?.id ?? '')
    }
  }, [filteredSources, sourceId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amount)
    if (!sourceId) {
      setFormError('Create or select a source for this entry type first.')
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
      subtitle="Record an income or expense transaction in BDT (৳)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
                  onClick={() => setType(kind)}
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

        <div>
          <label
            htmlFor="modal-entry-source"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569]"
          >
            Source Category
          </label>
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
        </div>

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
