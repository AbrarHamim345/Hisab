import { describe, expect, it } from 'vitest'
import { buildEntriesCsv, sanitizeCsvCell } from './csv'
import { formatBdt, formatSignedBdt } from './currency'
import { computeEntryReport, computeOverallReport, computeSourceReport } from './rollover'
import { SEED_SOURCES, SEED_TRANSACTIONS } from './seed'
import { clearLocalLedger, loadLocalLedger, normalizeLedgerSnapshot } from './storage'

describe('Hisab rollover & reporting engine', () => {
  it('calculates Jul-Dec 2026 surplus and deficit carry-forward accurately', () => {
    const h2 = computeOverallReport(SEED_TRANSACTIONS, {
      periodType: 'HALF_YEARLY',
      year: 2026,
      month: 12,
      halfYearMode: 'CALENDAR_HALF',
      includeRollover: true,
    })

    expect(h2.buckets).toHaveLength(6)
    // July: +17,000 surplus
    expect(h2.buckets[0]?.closingBalance).toBe(17000)
    expect(h2.buckets[0]?.status).toBe('SURPLUS')

    // August: +17,000 + 57,000 - 69,000 = +5,000
    expect(h2.buckets[1]?.openingRollover).toBe(17000)
    expect(h2.buckets[1]?.closingBalance).toBe(5000)

    // September: +5,000 + 48,500 - 60,000 = -6,500 deficit (ঘাটতি)
    expect(h2.buckets[2]?.openingRollover).toBe(5000)
    expect(h2.buckets[2]?.closingBalance).toBe(-6500)
    expect(h2.buckets[2]?.status).toBe('DEFICIT')

    // October: -6,500 + 64,000 - 34,500 = +23,000 recovered surplus
    expect(h2.buckets[3]?.openingRollover).toBe(-6500)
    expect(h2.buckets[3]?.closingBalance).toBe(23000)
    expect(h2.buckets[3]?.status).toBe('SURPLUS')

    // December: +8,000 + 81,000 - 44,500 = +44,500
    expect(h2.buckets[5]?.openingRollover).toBe(8000)
    expect(h2.buckets[5]?.closingBalance).toBe(44500)
    expect(h2.closingBalance).toBe(44500)
  })

  it('respects includeRollover=false for isolated monthly reporting', () => {
    const octWithRollover = computeOverallReport(SEED_TRANSACTIONS, {
      periodType: 'MONTHLY',
      year: 2026,
      month: 10,
      halfYearMode: 'CALENDAR_HALF',
      includeRollover: true,
    })
    expect(octWithRollover.openingCarryForward).toBe(-6500)
    expect(octWithRollover.closingBalance).toBe(23000)

    const octWithoutRollover = computeOverallReport(SEED_TRANSACTIONS, {
      periodType: 'MONTHLY',
      year: 2026,
      month: 10,
      halfYearMode: 'CALENDAR_HALF',
      includeRollover: false,
    })
    expect(octWithoutRollover.openingCarryForward).toBe(0)
    expect(octWithoutRollover.closingBalance).toBe(29500)
  })

  it('computes rolling 6-month windows and source shares', () => {
    const rolling = computeOverallReport(SEED_TRANSACTIONS, {
      periodType: 'HALF_YEARLY',
      year: 2026,
      month: 11,
      halfYearMode: 'ROLLING',
      includeRollover: true,
    })
    expect(rolling.startDate).toBe('2026-06-01')
    expect(rolling.endDate).toBe('2026-11-30')
    expect(rolling.closingBalance).toBe(8000)

    const sourceRep = computeSourceReport(SEED_SOURCES, SEED_TRANSACTIONS, {
      periodType: 'YEARLY',
      year: 2026,
      month: 12,
      halfYearMode: 'CALENDAR_HALF',
      includeRollover: true,
    })
    const incomeShareSum = sourceRep.incomeSources.reduce((sum, item) => sum + item.sharePercent, 0)
    expect(incomeShareSum).toBeCloseTo(100, 0)
  })

  it('filters entries and protects CSV cells against formula injection', () => {
    const entriesRep = computeEntryReport(
      SEED_SOURCES,
      SEED_TRANSACTIONS,
      {
        periodType: 'MONTHLY',
        year: 2026,
        month: 9,
        halfYearMode: 'CALENDAR_HALF',
        includeRollover: true,
      },
      { search: 'hardware' },
    )
    expect(entriesRep.totalCount).toBe(1)
    expect(entriesRep.entries[0]?.amount).toBe(22000)

    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"')
    const csv = buildEntriesCsv(entriesRep.entries)
    expect(csv).toContain('Laptop SSD upgrade & lab hardware kit')
  })

  it('formats BDT currency with explicit signs', () => {
    expect(formatBdt(14500)).toBe('৳14,500')
    expect(formatSignedBdt(6500)).toBe('+৳6,500')
    expect(formatSignedBdt(-6500)).toBe('-৳6,500')
  })

  it('aggregates sub-categories in reports, filters entries by subCategoryId, and migrates legacy snapshots', () => {
    const sourceRep = computeSourceReport(SEED_SOURCES, SEED_TRANSACTIONS, {
      periodType: 'MONTHLY',
      year: 2026,
      month: 12,
      halfYearMode: 'CALENDAR_HALF',
      includeRollover: true,
    })

    const freelance = sourceRep.incomeSources.find((s) => s.sourceId === 'src-freelance')
    expect(freelance?.subCategories?.length).toBeGreaterThanOrEqual(2)
    const gigs = freelance?.subCategories?.find((sub) => sub.subCategoryId === 'sub-free-gigs')
    expect(gigs?.totalAmount).toBe(28000)

    const filtered = computeEntryReport(
      SEED_SOURCES,
      SEED_TRANSACTIONS,
      {
        periodType: 'MONTHLY',
        year: 2026,
        month: 12,
        halfYearMode: 'CALENDAR_HALF',
        includeRollover: true,
      },
      { sourceId: 'src-freelance', subCategoryId: 'sub-free-tuition' },
    )
    expect(filtered.totalCount).toBe(1)
    expect(filtered.entries[0]?.subCategoryName).toBe('Home Tuition')

    const csv = buildEntriesCsv(filtered.entries)
    expect(csv).toContain('"Sub Category"')
    expect(csv).toContain('"Home Tuition"')

    const migrated = normalizeLedgerSnapshot({
      sources: [
        { id: 'legacy-src', name: 'Legacy Cash', kind: 'INCOME', description: 'Old entry source' },
      ],
      transactions: [
        {
          id: 'legacy-tx',
          sourceId: 'legacy-src',
          type: 'INCOME',
          amount: 1200,
          date: '2026-12-01',
          note: 'Legacy item',
        },
      ],
    })
    expect(migrated.sources[0]?.subCategories?.[0]?.name).toBe('General')
    expect(migrated.transactions[0]?.subCategoryName).toBe('General')

    const initialEmpty = loadLocalLedger()
    expect(initialEmpty.sources).toHaveLength(0)
    expect(initialEmpty.transactions).toHaveLength(0)

    const cleared = clearLocalLedger()
    expect(cleared.sources).toHaveLength(0)
    expect(cleared.transactions).toHaveLength(0)
  })
})
