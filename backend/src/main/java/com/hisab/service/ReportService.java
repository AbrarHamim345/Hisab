package com.hisab.service;

import com.hisab.domain.BalanceStatus;
import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.domain.Source;
import com.hisab.domain.SourceKind;
import com.hisab.domain.SubCategory;
import com.hisab.domain.Transaction;
import com.hisab.domain.TransactionType;
import com.hisab.dto.EntryReportDto;
import com.hisab.dto.MonthBucketDto;
import com.hisab.dto.OverallReportDto;
import com.hisab.dto.SourceBreakdownDto;
import com.hisab.dto.SourceReportDto;
import com.hisab.dto.SubCategoryBreakdownDto;
import com.hisab.dto.TransactionDto;
import com.hisab.repository.LedgerRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * Multi-period reporting engine computing chronological carry-forward rollover balances
 * (উদ্বৃত্ত / ঘাটতি), source-wise breakdowns, and filterable entry-level reports.
 */
@Service
public class ReportService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final DateTimeFormatter MONTH_LABEL_FORMAT =
            DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter FULL_MONTH_LABEL_FORMAT =
            DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);

    private final LedgerRepository ledgerRepository;
    private final LedgerService ledgerService;

    public ReportService(LedgerRepository ledgerRepository, LedgerService ledgerService) {
        this.ledgerRepository = ledgerRepository;
        this.ledgerService = ledgerService;
    }

    public OverallReportDto getOverallReport(
            ReportPeriod period,
            String anchor,
            boolean includeRollover,
            HalfYearMode halfYearMode) {
        ReportPeriod effectivePeriod = (period == null) ? ReportPeriod.MONTHLY : period;
        HalfYearMode effectiveHalfMode = (halfYearMode == null) ? HalfYearMode.CALENDAR_HALF : halfYearMode;
        YearMonth anchorMonth = parseAnchor(anchor);
        WindowSpec window = resolveWindow(effectivePeriod, effectiveHalfMode, anchorMonth);

        List<Transaction> allTransactions = ledgerRepository.findAllTransactions();
        Map<YearMonth, BigDecimal> incomeByMonth = new HashMap<>();
        Map<YearMonth, BigDecimal> expenseByMonth = new HashMap<>();
        YearMonth earliestMonth = window.startMonth;

        for (Transaction tx : allTransactions) {
            YearMonth txMonth = YearMonth.from(tx.getDate());
            if (txMonth.isBefore(earliestMonth)) {
                earliestMonth = txMonth;
            }
            if (tx.getType() == TransactionType.INCOME) {
                incomeByMonth.merge(txMonth, tx.getAmount(), BigDecimal::add);
            } else {
                expenseByMonth.merge(txMonth, tx.getAmount(), BigDecimal::add);
            }
        }

        List<MonthBucketDto> rolloverTimeline = buildMonthlyTimeline(
                earliestMonth, window.endMonth, BigDecimal.ZERO, incomeByMonth, expenseByMonth);

        List<MonthBucketDto> periodBuckets;
        BigDecimal openingCarryForward;
        if (includeRollover) {
            periodBuckets = new ArrayList<>();
            for (MonthBucketDto bucket : rolloverTimeline) {
                YearMonth ym = YearMonth.parse(bucket.getMonth());
                if (!ym.isBefore(window.startMonth) && !ym.isAfter(window.endMonth)) {
                    periodBuckets.add(bucket);
                }
            }
            openingCarryForward = periodBuckets.isEmpty()
                    ? ZERO
                    : periodBuckets.get(0).getOpeningCarryForward();
        } else {
            openingCarryForward = ZERO;
            periodBuckets = buildMonthlyTimeline(
                    window.startMonth, window.endMonth, BigDecimal.ZERO, incomeByMonth, expenseByMonth);
        }

        BigDecimal totalIncome = ZERO;
        BigDecimal totalExpense = ZERO;
        for (MonthBucketDto bucket : periodBuckets) {
            totalIncome = totalIncome.add(bucket.getIncome());
            totalExpense = totalExpense.add(bucket.getExpense());
        }

        BigDecimal periodNet = totalIncome.subtract(totalExpense).setScale(2, RoundingMode.HALF_UP);
        BigDecimal closingBalance = openingCarryForward.add(periodNet).setScale(2, RoundingMode.HALF_UP);
        BalanceStatus status = resolveStatus(closingBalance);

        return new OverallReportDto(
                effectivePeriod,
                effectiveHalfMode,
                anchorMonth.toString(),
                window.startDate,
                window.endDate,
                window.label,
                includeRollover,
                openingCarryForward,
                totalIncome.setScale(2, RoundingMode.HALF_UP),
                totalExpense.setScale(2, RoundingMode.HALF_UP),
                periodNet,
                closingBalance,
                status,
                periodBuckets,
                rolloverTimeline);
    }

    public SourceReportDto getSourceReport(
            ReportPeriod period,
            String anchor,
            boolean includeRollover,
            HalfYearMode halfYearMode) {
        OverallReportDto overall = getOverallReport(period, anchor, includeRollover, halfYearMode);
        LocalDate startDate = overall.getStartDate();
        LocalDate endDate = overall.getEndDate();

        List<Source> sources = ledgerRepository.findAllSources();
        List<SourceBreakdownDto> incomeSources = new ArrayList<>();
        List<SourceBreakdownDto> expenseSources = new ArrayList<>();

        for (Source source : sources) {
            int count = 0;
            BigDecimal sourceTotal = ZERO;
            Map<String, Integer> subCounts = new HashMap<>();
            Map<String, BigDecimal> subTotals = new HashMap<>();

            for (Transaction tx : source.getTransactions()) {
                LocalDate date = tx.getDate();
                if (!date.isBefore(startDate) && !date.isAfter(endDate)) {
                    count++;
                    sourceTotal = sourceTotal.add(tx.getAmount());
                    String subId = tx.getSubCategoryId();
                    subCounts.merge(subId, 1, Integer::sum);
                    subTotals.merge(subId, tx.getAmount(), BigDecimal::add);
                }
            }
            sourceTotal = sourceTotal.setScale(2, RoundingMode.HALF_UP);

            List<SubCategoryBreakdownDto> subBreakdowns = new ArrayList<>();
            for (SubCategory sub : source.getSubCategories()) {
                int subCount = subCounts.getOrDefault(sub.getId(), 0);
                BigDecimal subTotal = subTotals.getOrDefault(sub.getId(), ZERO).setScale(2, RoundingMode.HALF_UP);
                BigDecimal subShare = computeSharePercent(subTotal, sourceTotal);
                subBreakdowns.add(new SubCategoryBreakdownDto(
                        sub.getId(),
                        sub.getName(),
                        sub.getDescription(),
                        subCount,
                        subTotal,
                        subShare));
            }
            subBreakdowns.sort(Comparator.comparing(SubCategoryBreakdownDto::getTotalAmount).reversed()
                    .thenComparing(SubCategoryBreakdownDto::getSubCategoryName, String.CASE_INSENSITIVE_ORDER));

            BigDecimal denominator = (source.getKind() == SourceKind.INCOME)
                    ? overall.getTotalIncome()
                    : overall.getTotalExpense();
            BigDecimal sharePercent = computeSharePercent(sourceTotal, denominator);

            SourceBreakdownDto breakdown = new SourceBreakdownDto(
                    source.getId(),
                    source.getName(),
                    source.getKind(),
                    source.getDescription(),
                    count,
                    sourceTotal,
                    sharePercent,
                    subBreakdowns);

            if (source.getKind() == SourceKind.INCOME) {
                incomeSources.add(breakdown);
            } else {
                expenseSources.add(breakdown);
            }
        }

        Comparator<SourceBreakdownDto> byTotalDescThenName = Comparator
                .comparing(SourceBreakdownDto::getTotalAmount).reversed()
                .thenComparing(SourceBreakdownDto::getSourceName, String.CASE_INSENSITIVE_ORDER);
        incomeSources.sort(byTotalDescThenName);
        expenseSources.sort(byTotalDescThenName);

        return new SourceReportDto(
                overall.getPeriod(),
                overall.getStartDate(),
                overall.getEndDate(),
                overall.getLabel(),
                overall.isIncludeRollover(),
                overall.getOpeningCarryForward(),
                overall.getTotalIncome(),
                overall.getTotalExpense(),
                overall.getClosingBalance(),
                incomeSources,
                expenseSources);
    }

    public EntryReportDto getEntryReport(
            ReportPeriod period,
            String anchor,
            HalfYearMode halfYearMode,
            String sourceId,
            TransactionType type,
            String search) {
        return getEntryReport(period, anchor, halfYearMode, sourceId, null, type, search);
    }

    public EntryReportDto getEntryReport(
            ReportPeriod period,
            String anchor,
            HalfYearMode halfYearMode,
            String sourceId,
            String subCategoryId,
            TransactionType type,
            String search) {
        ReportPeriod effectivePeriod = (period == null) ? ReportPeriod.MONTHLY : period;
        HalfYearMode effectiveHalfMode = (halfYearMode == null) ? HalfYearMode.CALENDAR_HALF : halfYearMode;
        YearMonth anchorMonth = parseAnchor(anchor);
        WindowSpec window = resolveWindow(effectivePeriod, effectiveHalfMode, anchorMonth);

        List<TransactionDto> entries = ledgerService.listTransactions(
                sourceId, subCategoryId, type, window.startDate, window.endDate, search);

        BigDecimal totalIncome = ZERO;
        BigDecimal totalExpense = ZERO;
        for (TransactionDto entry : entries) {
            if (entry.getType() == TransactionType.INCOME) {
                totalIncome = totalIncome.add(entry.getAmount());
            } else {
                totalExpense = totalExpense.add(entry.getAmount());
            }
        }

        totalIncome = totalIncome.setScale(2, RoundingMode.HALF_UP);
        totalExpense = totalExpense.setScale(2, RoundingMode.HALF_UP);
        BigDecimal netAmount = totalIncome.subtract(totalExpense).setScale(2, RoundingMode.HALF_UP);

        return new EntryReportDto(
                effectivePeriod,
                window.startDate,
                window.endDate,
                window.label,
                entries.size(),
                totalIncome,
                totalExpense,
                netAmount,
                entries);
    }

    public YearMonth parseAnchor(String anchor) {
        if (anchor == null || anchor.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(anchor.trim());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Invalid anchor '" + anchor + "'; expected YYYY-MM format");
        }
    }

    private List<MonthBucketDto> buildMonthlyTimeline(
            YearMonth startMonth,
            YearMonth endMonth,
            BigDecimal initialOpening,
            Map<YearMonth, BigDecimal> incomeByMonth,
            Map<YearMonth, BigDecimal> expenseByMonth) {
        List<MonthBucketDto> buckets = new ArrayList<>();
        BigDecimal runningCarry = initialOpening.setScale(2, RoundingMode.HALF_UP);

        YearMonth current = startMonth;
        while (!current.isAfter(endMonth)) {
            BigDecimal opening = runningCarry;
            BigDecimal income = incomeByMonth.getOrDefault(current, ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal expense = expenseByMonth.getOrDefault(current, ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal periodNet = income.subtract(expense).setScale(2, RoundingMode.HALF_UP);
            BigDecimal closing = opening.add(income).subtract(expense).setScale(2, RoundingMode.HALF_UP);

            buckets.add(new MonthBucketDto(
                    current.toString(),
                    current.format(MONTH_LABEL_FORMAT),
                    opening,
                    income,
                    expense,
                    periodNet,
                    closing));

            runningCarry = closing;
            current = current.plusMonths(1);
        }
        return buckets;
    }

    private WindowSpec resolveWindow(ReportPeriod period, HalfYearMode halfYearMode, YearMonth anchorMonth) {
        int year = anchorMonth.getYear();
        YearMonth startMonth;
        YearMonth endMonth;
        String label;

        switch (period) {
            case MONTHLY -> {
                startMonth = anchorMonth;
                endMonth = anchorMonth;
                label = anchorMonth.format(FULL_MONTH_LABEL_FORMAT);
            }
            case HALF_YEARLY -> {
                if (halfYearMode == HalfYearMode.ROLLING) {
                    startMonth = anchorMonth.minusMonths(5);
                    endMonth = anchorMonth;
                    label = "Rolling 6M (" + startMonth.format(MONTH_LABEL_FORMAT)
                            + " - " + endMonth.format(MONTH_LABEL_FORMAT) + ")";
                } else {
                    if (anchorMonth.getMonthValue() <= 6) {
                        startMonth = YearMonth.of(year, 1);
                        endMonth = YearMonth.of(year, 6);
                        label = "H1 " + year + " (Jan - Jun " + year + ")";
                    } else {
                        startMonth = YearMonth.of(year, 7);
                        endMonth = YearMonth.of(year, 12);
                        label = "H2 " + year + " (Jul - Dec " + year + ")";
                    }
                }
            }
            case YEARLY -> {
                startMonth = YearMonth.of(year, 1);
                endMonth = YearMonth.of(year, 12);
                label = "Year " + year;
            }
            default -> throw new IllegalArgumentException("Unsupported report period: " + period);
        }

        return new WindowSpec(
                startMonth,
                endMonth,
                startMonth.atDay(1),
                endMonth.atEndOfMonth(),
                label);
    }

    private static BigDecimal computeSharePercent(BigDecimal amount, BigDecimal total) {
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            return ZERO;
        }
        return amount.multiply(HUNDRED).divide(total, 2, RoundingMode.HALF_UP);
    }

    private static BalanceStatus resolveStatus(BigDecimal closingBalance) {
        int cmp = closingBalance.compareTo(BigDecimal.ZERO);
        if (cmp > 0) {
            return BalanceStatus.SURPLUS;
        }
        if (cmp < 0) {
            return BalanceStatus.DEFICIT;
        }
        return BalanceStatus.BALANCED;
    }

    private static final class WindowSpec {
        private final YearMonth startMonth;
        private final YearMonth endMonth;
        private final LocalDate startDate;
        private final LocalDate endDate;
        private final String label;

        private WindowSpec(
                YearMonth startMonth,
                YearMonth endMonth,
                LocalDate startDate,
                LocalDate endDate,
                String label) {
            this.startMonth = startMonth;
            this.endMonth = endMonth;
            this.startDate = startDate;
            this.endDate = endDate;
            this.label = label;
        }
    }
}
