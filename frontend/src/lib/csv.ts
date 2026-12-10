import type { Transaction } from '../types/hisab'

const FORMULA_PREFIX = /^[=+\-@\t\r]/

export function sanitizeCsvCell(value: string | number): string {
  const raw = String(value ?? '')
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw
  const escaped = safe.replace(/"/g, '""')
  return `"${escaped}"`
}

export function buildEntriesCsv(entries: Transaction[]): string {
  const header = [
    'Date',
    'Type',
    'Source',
    'Sub Category',
    'Amount (BDT)',
    'Signed Impact (BDT)',
    'Note',
  ]
  const rows = entries.map((entry) => {
    const signed = entry.type === 'INCOME' ? entry.amount : -entry.amount
    return [
      sanitizeCsvCell(entry.date),
      sanitizeCsvCell(entry.type),
      sanitizeCsvCell(entry.sourceName ?? entry.sourceId),
      sanitizeCsvCell(entry.subCategoryName ?? 'General'),
      sanitizeCsvCell(entry.amount.toFixed(2)),
      sanitizeCsvCell(signed.toFixed(2)),
      sanitizeCsvCell(entry.note),
    ].join(',')
  })

  return [header.map(sanitizeCsvCell).join(','), ...rows].join('\r\n')
}

export function downloadEntriesCsv(entries: Transaction[], filename: string): void {
  const csv = buildEntriesCsv(entries)
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
