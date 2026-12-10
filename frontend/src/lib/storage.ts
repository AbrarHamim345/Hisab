import { SEED_SOURCES, SEED_TRANSACTIONS } from './seed'
import type { Source, Transaction } from '../types/hisab'

const SOURCES_KEY = 'hisab.ledger.sources.v1'
const TRANSACTIONS_KEY = 'hisab.ledger.transactions.v1'

export interface LocalLedgerSnapshot {
  sources: Source[]
  transactions: Transaction[]
}

function cloneSeed(): LocalLedgerSnapshot {
  return {
    sources: SEED_SOURCES.map((s) => ({ ...s })),
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
  }
}

export function loadLocalLedger(): LocalLedgerSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return cloneSeed()
  }

  try {
    const rawSources = window.localStorage.getItem(SOURCES_KEY)
    const rawTx = window.localStorage.getItem(TRANSACTIONS_KEY)
    if (!rawSources || !rawTx) {
      const seed = cloneSeed()
      saveLocalLedger(seed)
      return seed
    }

    const parsedSources = JSON.parse(rawSources) as Source[]
    const parsedTx = JSON.parse(rawTx) as Transaction[]
    if (!Array.isArray(parsedSources) || !Array.isArray(parsedTx)) {
      const seed = cloneSeed()
      saveLocalLedger(seed)
      return seed
    }

    return {
      sources: parsedSources,
      transactions: parsedTx,
    }
  } catch {
    const seed = cloneSeed()
    saveLocalLedger(seed)
    return seed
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

export function resetLocalLedger(): LocalLedgerSnapshot {
  const seed = cloneSeed()
  saveLocalLedger(seed)
  return seed
}
