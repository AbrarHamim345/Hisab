import { SEED_SOURCES, SEED_TRANSACTIONS } from './seed'
import type { Source, SubCategory, Transaction } from '../types/hisab'

const SOURCES_KEY = 'hisab.ledger.sources.v2'
const TRANSACTIONS_KEY = 'hisab.ledger.transactions.v2'

export interface LocalLedgerSnapshot {
  sources: Source[]
  transactions: Transaction[]
}

export function defaultSubCategoryForSource(source: Pick<Source, 'id' | 'name'>): SubCategory {
  return {
    id: `sub-default-${source.id}`,
    name: 'General',
    sourceId: source.id,
    description: `Default sub-category for ${source.name}`,
  }
}

export function normalizeLedgerSnapshot(snapshot: LocalLedgerSnapshot): LocalLedgerSnapshot {
  const sources = snapshot.sources.map((source) => {
    const existingSubs = Array.isArray(source.subCategories) ? [...source.subCategories] : []
    if (existingSubs.length === 0) {
      existingSubs.push(defaultSubCategoryForSource(source))
    }
    return {
      ...source,
      subCategories: existingSubs,
    }
  })

  const sourceMap = new Map(sources.map((s) => [s.id, s]))

  const transactions = snapshot.transactions.map((tx) => {
    const owner = sourceMap.get(tx.sourceId)
    if (!owner) {
      return {
        ...tx,
        subCategoryId: tx.subCategoryId || `sub-default-${tx.sourceId}`,
        subCategoryName: tx.subCategoryName || 'General',
      }
    }

    const subs = owner.subCategories ?? []
    const matched = tx.subCategoryId ? subs.find((sub) => sub.id === tx.subCategoryId) : undefined
    if (matched) {
      return {
        ...tx,
        sourceName: tx.sourceName ?? owner.name,
        subCategoryId: matched.id,
        subCategoryName: matched.name,
      }
    }

    let fallback = subs.find((sub) => sub.name.toLowerCase() === 'general')
    if (!fallback) {
      fallback = defaultSubCategoryForSource(owner)
      subs.push(fallback)
    }
    return {
      ...tx,
      sourceName: tx.sourceName ?? owner.name,
      subCategoryId: fallback.id,
      subCategoryName: fallback.name,
    }
  })

  return { sources, transactions }
}

function emptySnapshot(): LocalLedgerSnapshot {
  return { sources: [], transactions: [] }
}

function cloneSeed(): LocalLedgerSnapshot {
  return normalizeLedgerSnapshot({
    sources: SEED_SOURCES.map((s) => ({
      ...s,
      subCategories: s.subCategories?.map((sub) => ({ ...sub })),
    })),
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
  })
}

export function loadLocalLedger(): LocalLedgerSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return emptySnapshot()
  }

  try {
    const rawSources = window.localStorage.getItem(SOURCES_KEY)
    const rawTx = window.localStorage.getItem(TRANSACTIONS_KEY)
    if (!rawSources || !rawTx) {
      const empty = emptySnapshot()
      saveLocalLedger(empty)
      return empty
    }

    const parsedSources = JSON.parse(rawSources) as Source[]
    const parsedTx = JSON.parse(rawTx) as Transaction[]
    if (!Array.isArray(parsedSources) || !Array.isArray(parsedTx)) {
      const empty = emptySnapshot()
      saveLocalLedger(empty)
      return empty
    }

    return normalizeLedgerSnapshot({
      sources: parsedSources,
      transactions: parsedTx,
    })
  } catch {
    const empty = emptySnapshot()
    saveLocalLedger(empty)
    return empty
  }
}

export function saveLocalLedger(snapshot: LocalLedgerSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(SOURCES_KEY, JSON.stringify(snapshot.sources))
    window.localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(snapshot.transactions))
  } catch {
    // Ignore quota errors in restricted browsing contexts
  }
}

export function clearLocalLedger(): LocalLedgerSnapshot {
  const empty = emptySnapshot()
  saveLocalLedger(empty)
  return empty
}

export function resetLocalLedger(): LocalLedgerSnapshot {
  const seed = cloneSeed()
  saveLocalLedger(seed)
  return seed
}
