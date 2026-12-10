const BDT_WHOLE_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const BDT_FIXED_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatBdt(amount: number, options?: { showDecimals?: boolean }): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(safe)
  const formatted = options?.showDecimals
    ? BDT_FIXED_FORMATTER.format(abs)
    : BDT_WHOLE_FORMATTER.format(Math.round(abs * 100) / 100)
  return safe < 0 ? `-৳${formatted}` : `৳${formatted}`
}

export function formatSignedBdt(amount: number, options?: { showDecimals?: boolean }): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(safe)
  const formatted = options?.showDecimals
    ? BDT_FIXED_FORMATTER.format(abs)
    : BDT_WHOLE_FORMATTER.format(Math.round(abs * 100) / 100)

  if (safe > 0) return `+৳${formatted}`
  if (safe < 0) return `-৳${formatted}`
  return `৳${formatted}`
}

export function formatCompactBdt(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(safe)
  const sign = safe < 0 ? '-' : ''
  if (abs >= 100000) {
    return `${sign}৳${(abs / 100000).toFixed(1)}L`
  }
  if (abs >= 1000) {
    return `${sign}৳${(abs / 1000).toFixed(0)}k`
  }
  return `${sign}৳${Math.round(abs)}`
}

export function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  if (!year || !month) return yearMonth
  const date = new Date(Date.UTC(year, month - 1, 1))
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate
  const [year, month, day] = parts
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
