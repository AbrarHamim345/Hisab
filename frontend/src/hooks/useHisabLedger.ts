import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ApiUnavailableError,
  createSourceApi,
  createTransactionApi,
  deleteSourceApi,
  deleteTransactionApi,
  fetchAllSources,
  fetchAllTransactions,
  isApiConfigured,
  resetDemoApi,
  updateSourceApi,
  updateTransactionApi,
} from '../lib/api'
import { loadLocalLedger, resetLocalLedger, saveLocalLedger } from '../lib/storage'
import type {
  ConnectionMode,
  Source,
  SourceInput,
  Transaction,
  TransactionInput,
} from '../types/hisab'

function generateClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export interface HisabLedgerState {
  sources: Source[]
  transactions: Transaction[]
  connectionMode: ConnectionMode
  isLoading: boolean
  isMutating: boolean
  errorMessage: string | null
  noticeMessage: string | null
  clearNotice: () => void
  clearError: () => void
  retryApiConnection: () => Promise<void>
  resetDemoData: () => Promise<void>
  addSource: (input: SourceInput) => Promise<boolean>
  editSource: (id: string, input: SourceInput) => Promise<boolean>
  removeSource: (id: string) => Promise<boolean>
  addTransaction: (input: TransactionInput) => Promise<boolean>
  editTransaction: (id: string, input: TransactionInput) => Promise<boolean>
  removeTransaction: (id: string) => Promise<boolean>
}

export function useHisabLedger(): HisabLedgerState {
  const [sources, setSources] = useState<Source[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(
    isApiConfigured() ? 'api-live' : 'demo-local',
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isMutating, setIsMutating] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null)

  const activateLocalFallback = useCallback((notice?: string) => {
    const local = loadLocalLedger()
    setSources(local.sources)
    setTransactions(local.transactions)
    setConnectionMode('demo-local')
    if (notice) setNoticeMessage(notice)
  }, [])

  const loadLedger = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)

    if (!isApiConfigured()) {
      activateLocalFallback()
      setIsLoading(false)
      return
    }

    try {
      const [apiSources, apiTransactions] = await Promise.all([
        fetchAllSources(),
        fetchAllTransactions(),
      ])
      setSources(apiSources)
      setTransactions(apiTransactions)
      setConnectionMode('api-live')
      setNoticeMessage(null)
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        activateLocalFallback('Java API unreachable — running in Local Demo Mode.')
      } else {
        activateLocalFallback('Switched to Local Demo Mode.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [activateLocalFallback])

  useEffect(() => {
    void loadLedger()
  }, [loadLedger])

  const persistLocal = useCallback((nextSources: Source[], nextTransactions: Transaction[]) => {
    setSources(nextSources)
    setTransactions(nextTransactions)
    saveLocalLedger({ sources: nextSources, transactions: nextTransactions })
  }, [])

  const retryApiConnection = useCallback(async () => {
    if (!isApiConfigured()) {
      setNoticeMessage('Set VITE_API_BASE_URL in .env to connect a live Java Spring Boot backend.')
      return
    }
    await loadLedger()
  }, [loadLedger])

  const resetDemoData = useCallback(async () => {
    setIsMutating(true)
    setErrorMessage(null)
    try {
      if (connectionMode === 'api-live') {
        await resetDemoApi()
        const [apiSources, apiTransactions] = await Promise.all([
          fetchAllSources(),
          fetchAllTransactions(),
        ])
        setSources(apiSources)
        setTransactions(apiTransactions)
        setNoticeMessage('Java backend dataset reset to Jul–Dec 2026 sample ledger.')
      } else {
        const snapshot = resetLocalLedger()
        setSources(snapshot.sources)
        setTransactions(snapshot.transactions)
        setNoticeMessage('Demo ledger reset to Jul–Dec 2026 sample dataset.')
      }
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        const snapshot = resetLocalLedger()
        setSources(snapshot.sources)
        setTransactions(snapshot.transactions)
        setConnectionMode('demo-local')
        setNoticeMessage('Java API offline — reset Local Demo Mode dataset.')
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to reset demo dataset.')
      }
    } finally {
      setIsMutating(false)
    }
  }, [connectionMode])

  const addSource = useCallback(
    async (input: SourceInput): Promise<boolean> => {
      const trimmedName = input.name.trim()
      if (!trimmedName) {
        setErrorMessage('Source name is required.')
        return false
      }
      setIsMutating(true)
      setErrorMessage(null)
      const payload: SourceInput = {
        name: trimmedName,
        kind: input.kind,
        description: input.description.trim(),
      }

      try {
        if (connectionMode === 'api-live') {
          const created = await createSourceApi(payload)
          setSources((prev) => [...prev, created])
          setNoticeMessage(`Source "${created.name}" created.`)
          return true
        }

        const created: Source = { id: generateClientId('src'), ...payload }
        persistLocal([...sources, created], transactions)
        setNoticeMessage(`Source "${created.name}" added.`)
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          const created: Source = { id: generateClientId('src'), ...payload }
          setConnectionMode('demo-local')
          persistLocal([...sources, created], transactions)
          setNoticeMessage(`API offline — saved "${created.name}" to Local Demo Mode.`)
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to create source.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  const editSource = useCallback(
    async (id: string, input: SourceInput): Promise<boolean> => {
      const trimmedName = input.name.trim()
      if (!trimmedName) {
        setErrorMessage('Source name is required.')
        return false
      }
      setIsMutating(true)
      setErrorMessage(null)
      const payload: SourceInput = {
        name: trimmedName,
        kind: input.kind,
        description: input.description.trim(),
      }

      try {
        if (connectionMode === 'api-live') {
          const updated = await updateSourceApi(id, payload)
          setSources((prev) => prev.map((s) => (s.id === id ? updated : s)))
          setTransactions((prev) =>
            prev.map((t) =>
              t.sourceId === id ? { ...t, sourceName: updated.name, type: updated.kind } : t,
            ),
          )
          setNoticeMessage(`Source "${updated.name}" updated.`)
          return true
        }

        const nextSources = sources.map((s) => (s.id === id ? { ...s, ...payload } : s))
        const nextTx = transactions.map((t) =>
          t.sourceId === id ? { ...t, sourceName: payload.name, type: payload.kind } : t,
        )
        persistLocal(nextSources, nextTx)
        setNoticeMessage(`Source "${payload.name}" updated.`)
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          const nextSources = sources.map((s) => (s.id === id ? { ...s, ...payload } : s))
          const nextTx = transactions.map((t) =>
            t.sourceId === id ? { ...t, sourceName: payload.name, type: payload.kind } : t,
          )
          setConnectionMode('demo-local')
          persistLocal(nextSources, nextTx)
          setNoticeMessage(`API offline — updated "${payload.name}" locally.`)
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to update source.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  const removeSource = useCallback(
    async (id: string): Promise<boolean> => {
      setIsMutating(true)
      setErrorMessage(null)
      try {
        if (connectionMode === 'api-live') {
          await deleteSourceApi(id)
          setSources((prev) => prev.filter((s) => s.id !== id))
          setTransactions((prev) => prev.filter((t) => t.sourceId !== id))
          setNoticeMessage('Source and its entries removed.')
          return true
        }

        persistLocal(
          sources.filter((s) => s.id !== id),
          transactions.filter((t) => t.sourceId !== id),
        )
        setNoticeMessage('Source and its entries removed.')
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          setConnectionMode('demo-local')
          persistLocal(
            sources.filter((s) => s.id !== id),
            transactions.filter((t) => t.sourceId !== id),
          )
          setNoticeMessage('API offline — removed source locally.')
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to delete source.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<boolean> => {
      if (!input.sourceId) {
        setErrorMessage('Please choose a source.')
        return false
      }
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        setErrorMessage('Amount must be greater than ৳0.')
        return false
      }
      if (!input.date) {
        setErrorMessage('Entry date is required.')
        return false
      }

      setIsMutating(true)
      setErrorMessage(null)
      const sourceMatch = sources.find((s) => s.id === input.sourceId)
      const payload: TransactionInput = {
        sourceId: input.sourceId,
        type: sourceMatch ? sourceMatch.kind : input.type,
        amount: Math.round(input.amount * 100) / 100,
        date: input.date,
        note: input.note.trim(),
      }

      try {
        if (connectionMode === 'api-live') {
          const created = await createTransactionApi(payload)
          setTransactions((prev) => [...prev, created])
          setNoticeMessage('Ledger entry recorded.')
          return true
        }

        const created: Transaction = {
          id: generateClientId('tx'),
          ...payload,
          sourceName: sourceMatch?.name,
        }
        persistLocal(sources, [...transactions, created])
        setNoticeMessage('Ledger entry recorded.')
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          const created: Transaction = {
            id: generateClientId('tx'),
            ...payload,
            sourceName: sourceMatch?.name,
          }
          setConnectionMode('demo-local')
          persistLocal(sources, [...transactions, created])
          setNoticeMessage('API offline — entry saved to Local Demo Mode.')
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to record entry.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  const editTransaction = useCallback(
    async (id: string, input: TransactionInput): Promise<boolean> => {
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        setErrorMessage('Amount must be greater than ৳0.')
        return false
      }
      if (!input.date) {
        setErrorMessage('Entry date is required.')
        return false
      }

      setIsMutating(true)
      setErrorMessage(null)
      const sourceMatch = sources.find((s) => s.id === input.sourceId)
      const payload: TransactionInput = {
        sourceId: input.sourceId,
        type: sourceMatch ? sourceMatch.kind : input.type,
        amount: Math.round(input.amount * 100) / 100,
        date: input.date,
        note: input.note.trim(),
      }

      try {
        if (connectionMode === 'api-live') {
          const updated = await updateTransactionApi(id, payload)
          setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)))
          setNoticeMessage('Ledger entry updated.')
          return true
        }

        const nextTx = transactions.map((t) =>
          t.id === id ? { ...t, ...payload, sourceName: sourceMatch?.name ?? t.sourceName } : t,
        )
        persistLocal(sources, nextTx)
        setNoticeMessage('Ledger entry updated.')
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          const nextTx = transactions.map((t) =>
            t.id === id ? { ...t, ...payload, sourceName: sourceMatch?.name ?? t.sourceName } : t,
          )
          setConnectionMode('demo-local')
          persistLocal(sources, nextTx)
          setNoticeMessage('API offline — updated entry locally.')
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to update entry.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  const removeTransaction = useCallback(
    async (id: string): Promise<boolean> => {
      setIsMutating(true)
      setErrorMessage(null)
      try {
        if (connectionMode === 'api-live') {
          await deleteTransactionApi(id)
          setTransactions((prev) => prev.filter((t) => t.id !== id))
          setNoticeMessage('Entry deleted.')
          return true
        }

        persistLocal(
          sources,
          transactions.filter((t) => t.id !== id),
        )
        setNoticeMessage('Entry deleted.')
        return true
      } catch (err) {
        if (err instanceof ApiUnavailableError) {
          setConnectionMode('demo-local')
          persistLocal(
            sources,
            transactions.filter((t) => t.id !== id),
          )
          setNoticeMessage('API offline — deleted entry locally.')
          return true
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to delete entry.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [connectionMode, persistLocal, sources, transactions],
  )

  return useMemo(
    () => ({
      sources,
      transactions,
      connectionMode,
      isLoading,
      isMutating,
      errorMessage,
      noticeMessage,
      clearNotice: () => setNoticeMessage(null),
      clearError: () => setErrorMessage(null),
      retryApiConnection,
      resetDemoData,
      addSource,
      editSource,
      removeSource,
      addTransaction,
      editTransaction,
      removeTransaction,
    }),
    [
      sources,
      transactions,
      connectionMode,
      isLoading,
      isMutating,
      errorMessage,
      noticeMessage,
      retryApiConnection,
      resetDemoData,
      addSource,
      editSource,
      removeSource,
      addTransaction,
      editTransaction,
      removeTransaction,
    ],
  )
}
