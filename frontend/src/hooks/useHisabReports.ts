import { useEffect, useMemo, useState } from 'react'
import {
  fetchEntryReportApi,
  fetchOverallReportApi,
  fetchSourceReportApi,
} from '../lib/api'
import {
  computeEntryReport,
  computeOverallReport,
  computeSourceReport,
} from '../lib/rollover'
import type {
  ConnectionMode,
  EntryReport,
  OverallReport,
  ReportFilter,
  Source,
  SourceReport,
  Transaction,
  TransactionType,
} from '../types/hisab'

export function useHisabReports(
  connectionMode: ConnectionMode,
  sources: Source[],
  transactions: Transaction[],
  filter: ReportFilter,
  entryOptions: {
    sourceId: string
    subCategoryId: string
    type: TransactionType | 'ALL'
    search: string
  },
) {
  const localOverall = useMemo(
    () => computeOverallReport(transactions, filter),
    [transactions, filter],
  )
  const localSources = useMemo(
    () => computeSourceReport(sources, transactions, filter),
    [sources, transactions, filter],
  )
  const localEntries = useMemo(
    () => computeEntryReport(sources, transactions, filter, entryOptions),
    [sources, transactions, filter, entryOptions],
  )

  const [apiOverall, setApiOverall] = useState<OverallReport | null>(null)
  const [apiSources, setApiSources] = useState<SourceReport | null>(null)
  const [apiEntries, setApiEntries] = useState<EntryReport | null>(null)
  const [isFetchingReport, setIsFetchingReport] = useState(false)

  useEffect(() => {
    if (connectionMode !== 'api-live') {
      setApiOverall(null)
      setApiSources(null)
      setApiEntries(null)
      return
    }

    let cancelled = false
    setIsFetchingReport(true)

    Promise.all([
      fetchOverallReportApi(filter),
      fetchSourceReportApi(filter),
      fetchEntryReportApi(filter, entryOptions),
    ])
      .then(([overall, sourceRep, entryRep]) => {
        if (cancelled) return
        setApiOverall(overall)
        setApiSources(sourceRep)
        setApiEntries(entryRep)
      })
      .catch(() => {
        if (cancelled) return
        setApiOverall(null)
        setApiSources(null)
        setApiEntries(null)
      })
      .finally(() => {
        if (!cancelled) setIsFetchingReport(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    connectionMode,
    filter,
    entryOptions.sourceId,
    entryOptions.subCategoryId,
    entryOptions.type,
    entryOptions.search,
    transactions,
    sources,
  ])

  return {
    overallReport: connectionMode === 'api-live' && apiOverall ? apiOverall : localOverall,
    sourceReport: connectionMode === 'api-live' && apiSources ? apiSources : localSources,
    entryReport: connectionMode === 'api-live' && apiEntries ? apiEntries : localEntries,
    isFetchingReport,
  }
}
