import { useEffect, useState } from 'react'
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react'
import { DashboardView } from './components/dashboard/DashboardView'
import { TopNav } from './components/layout/TopNav'
import { ReportsCenterView } from './components/reports/ReportsCenterView'
import { SourcesEntriesView } from './components/sources/SourcesEntriesView'
import { EntryModal } from './components/ui/EntryModal'
import { DashboardSkeleton } from './components/ui/GlassPrimitives'
import { useHisabLedger } from './hooks/useHisabLedger'
import type { Transaction, TransactionInput, WorkspaceTab } from './types/hisab'

export function App() {
  const now = new Date()
  const ledger = useHisabLedger()
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard')
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)

  const defaultDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(
    Math.min(now.getDate(), 28),
  ).padStart(2, '0')}`

  useEffect(() => {
    if (!ledger.noticeMessage) return
    const timer = setTimeout(() => ledger.clearNotice(), 4500)
    return () => clearTimeout(timer)
  }, [ledger.noticeMessage, ledger.clearNotice])

  const handleOpenAddModal = () => {
    setEditingTransaction(null)
    setEntryModalOpen(true)
  }

  const handleOpenEditModal = (tx: Transaction) => {
    setEditingTransaction(tx)
    setEntryModalOpen(true)
  }

  const handleModalSubmit = async (input: TransactionInput, editingId?: string) => {
    if (editingId) {
      return ledger.editTransaction(editingId, input)
    }
    return ledger.addTransaction(input)
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        connectionMode={ledger.connectionMode}
        isMutating={ledger.isMutating}
        onRetryConnection={() => {
          void ledger.retryApiConnection()
        }}
        onClearAllData={() => {
          void ledger.clearAllData()
        }}
        onOpenAddEntry={handleOpenAddModal}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-6">
        {/* Feedback Banners */}
        {(ledger.errorMessage || ledger.noticeMessage) && (
          <div className="mb-5 space-y-2">
            {ledger.errorMessage && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#BE123C]"
              >
                <div className="flex items-center gap-2">
                  <WarningCircle size={18} weight="fill" aria-hidden="true" />
                  <span>{ledger.errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={ledger.clearError}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 hover:bg-[#FFE4E6]"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>
            )}

            {ledger.noticeMessage && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle size={18} weight="fill" aria-hidden="true" />
                  <span>{ledger.noticeMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={ledger.clearNotice}
                  aria-label="Dismiss notice"
                  className="rounded-lg p-1 hover:bg-[#D1FAE5]"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>
            )}
          </div>
        )}

        {ledger.isLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                sources={ledger.sources}
                transactions={ledger.transactions}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                onSelectYearMonth={(year, month) => {
                  setSelectedYear(year)
                  setSelectedMonth(month)
                }}
                isMutating={ledger.isMutating}
                onQuickAdd={ledger.addTransaction}
                onEditTransaction={handleOpenEditModal}
                onDeleteTransaction={ledger.removeTransaction}
                onOpenAddEntry={handleOpenAddModal}
                onNavigateSources={() => setActiveTab('sources')}
                onNavigateReports={() => setActiveTab('reports')}
              />
            )}

            {activeTab === 'sources' && (
              <SourcesEntriesView
                sources={ledger.sources}
                transactions={ledger.transactions}
                defaultDate={defaultDate}
                isMutating={ledger.isMutating}
                onCreateSource={ledger.addSource}
                onUpdateSource={ledger.editSource}
                onDeleteSource={ledger.removeSource}
                onCreateSubCategory={ledger.addSubCategory}
                onUpdateSubCategory={ledger.editSubCategory}
                onDeleteSubCategory={ledger.removeSubCategory}
                onAddTransaction={ledger.addTransaction}
                onEditTransaction={handleOpenEditModal}
                onDeleteTransaction={ledger.removeTransaction}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsCenterView
                connectionMode={ledger.connectionMode}
                sources={ledger.sources}
                transactions={ledger.transactions}
                initialYear={selectedYear}
                initialMonth={selectedMonth}
                isMutating={ledger.isMutating}
                onEditTransaction={handleOpenEditModal}
                onDeleteTransaction={ledger.removeTransaction}
              />
            )}
          </>
        )}
      </main>

      <footer className="mx-auto w-full max-w-7xl px-4 pb-6 pt-2 text-xs text-[#64748B] lg:px-6">
        <div className="flex flex-col items-start justify-between gap-2 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center">
          <span>Hisab (হিসাব) · BDT Carry-Forward Financial Ledger</span>
          <span className="font-numeric">
            Mode: {ledger.connectionMode === 'api-live' ? 'Java Spring Boot API' : 'Local Demo Storage'}
          </span>
        </div>
      </footer>

      <EntryModal
        isOpen={entryModalOpen}
        sources={ledger.sources}
        editingTransaction={editingTransaction}
        defaultDate={defaultDate}
        isMutating={ledger.isMutating}
        onClose={() => setEntryModalOpen(false)}
        onCreateSource={ledger.addSource}
        onCreateSubCategory={ledger.addSubCategory}
        onSubmit={handleModalSubmit}
      />
    </div>
  )
}

export default App
