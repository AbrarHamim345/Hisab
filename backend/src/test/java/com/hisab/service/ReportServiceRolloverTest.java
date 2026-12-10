package com.hisab.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.hisab.config.DataSeeder;
import com.hisab.config.StorageProperties;
import com.hisab.domain.BalanceStatus;
import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.dto.MonthBucketDto;
import com.hisab.dto.OverallReportDto;
import com.hisab.dto.SourceBreakdownDto;
import com.hisab.dto.SourceReportDto;
import com.hisab.repository.JsonLedgerRepository;
import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ReportServiceRolloverTest {

    private ReportService reportService;

    @BeforeEach
    void setUp() {
        StorageProperties props = new StorageProperties();
        props.setFile("none");
        props.setSeedOnEmpty(false);

        JsonLedgerRepository repository = new JsonLedgerRepository(props);
        DataSeeder seeder = new DataSeeder(repository, props);
        seeder.seedRepository();

        LedgerService ledgerService = new LedgerService(repository, seeder);
        reportService = new ReportService(repository, ledgerService);
    }

    @Test
    void monthlyRolloverPropagatesSurplusAndDeficitAcrossMonths() {
        OverallReportDto sep = reportService.getOverallReport(
                ReportPeriod.MONTHLY, "2026-09", true, HalfYearMode.CALENDAR_HALF);
        assertEquals(new BigDecimal("41000.00"), sep.getOpeningCarryForward());
        assertEquals(new BigDecimal("55000.00"), sep.getTotalIncome());
        assertEquals(new BigDecimal("108000.00"), sep.getTotalExpense());
        assertEquals(new BigDecimal("-53000.00"), sep.getPeriodNet());
        assertEquals(new BigDecimal("-12000.00"), sep.getClosingBalance());
        assertEquals(BalanceStatus.DEFICIT, sep.getStatus());

        OverallReportDto octWithRollover = reportService.getOverallReport(
                ReportPeriod.MONTHLY, "2026-10", true, HalfYearMode.CALENDAR_HALF);
        assertEquals(new BigDecimal("-12000.00"), octWithRollover.getOpeningCarryForward());
        assertEquals(new BigDecimal("4000.00"), octWithRollover.getPeriodNet());
        assertEquals(new BigDecimal("-8000.00"), octWithRollover.getClosingBalance());
        assertEquals(BalanceStatus.DEFICIT, octWithRollover.getStatus());

        OverallReportDto octStandalone = reportService.getOverallReport(
                ReportPeriod.MONTHLY, "2026-10", false, HalfYearMode.CALENDAR_HALF);
        assertEquals(new BigDecimal("0.00"), octStandalone.getOpeningCarryForward());
        assertEquals(new BigDecimal("4000.00"), octStandalone.getPeriodNet());
        assertEquals(new BigDecimal("4000.00"), octStandalone.getClosingBalance());
        assertEquals(BalanceStatus.SURPLUS, octStandalone.getStatus());

        OverallReportDto novWithRollover = reportService.getOverallReport(
                ReportPeriod.MONTHLY, "2026-11", true, HalfYearMode.CALENDAR_HALF);
        assertEquals(new BigDecimal("-8000.00"), novWithRollover.getOpeningCarryForward());
        assertEquals(new BigDecimal("32000.00"), novWithRollover.getPeriodNet());
        assertEquals(new BigDecimal("24000.00"), novWithRollover.getClosingBalance());
        assertEquals(BalanceStatus.SURPLUS, novWithRollover.getStatus());
    }

    @Test
    void halfYearlyCalendarAndRollingModesAndYearlyReportComputeExpectedWindows() {
        OverallReportDto h2Calendar = reportService.getOverallReport(
                ReportPeriod.HALF_YEARLY, "2026-12", true, HalfYearMode.CALENDAR_HALF);
        assertEquals("H2 2026 (Jul - Dec 2026)", h2Calendar.getLabel());
        assertEquals(6, h2Calendar.getPeriodBuckets().size());
        assertEquals(new BigDecimal("0.00"), h2Calendar.getOpeningCarryForward());
        assertEquals(new BigDecimal("395000.00"), h2Calendar.getTotalIncome());
        assertEquals(new BigDecimal("349000.00"), h2Calendar.getTotalExpense());
        assertEquals(new BigDecimal("46000.00"), h2Calendar.getClosingBalance());
        assertEquals(BalanceStatus.SURPLUS, h2Calendar.getStatus());

        MonthBucketDto decBucket = h2Calendar.getPeriodBuckets().get(5);
        assertEquals("2026-12", decBucket.getMonth());
        assertEquals(new BigDecimal("24000.00"), decBucket.getOpeningCarryForward());
        assertEquals(new BigDecimal("46000.00"), decBucket.getClosingBalance());

        OverallReportDto rolling6m = reportService.getOverallReport(
                ReportPeriod.HALF_YEARLY, "2026-11", true, HalfYearMode.ROLLING);
        assertEquals("Rolling 6M (Jun 2026 - Nov 2026)", rolling6m.getLabel());
        assertEquals(6, rolling6m.getPeriodBuckets().size());
        assertEquals("2026-06", rolling6m.getPeriodBuckets().get(0).getMonth());
        assertEquals("2026-11", rolling6m.getPeriodBuckets().get(5).getMonth());
        assertEquals(new BigDecimal("24000.00"), rolling6m.getClosingBalance());

        OverallReportDto yearly = reportService.getOverallReport(
                ReportPeriod.YEARLY, "2026-12", true, HalfYearMode.CALENDAR_HALF);
        assertEquals("Year 2026", yearly.getLabel());
        assertEquals(12, yearly.getPeriodBuckets().size());
        assertEquals(new BigDecimal("395000.00"), yearly.getTotalIncome());
        assertEquals(new BigDecimal("349000.00"), yearly.getTotalExpense());
        assertEquals(new BigDecimal("46000.00"), yearly.getClosingBalance());
    }

    @Test
    void sourceReportComputesExactSourceBreakdownAndSharePercentages() {
        SourceReportDto decSources = reportService.getSourceReport(
                ReportPeriod.MONTHLY, "2026-12", true, HalfYearMode.CALENDAR_HALF);

        assertEquals(2, decSources.getIncomeSources().size());
        assertEquals(3, decSources.getExpenseSources().size());

        SourceBreakdownDto salary = decSources.getIncomeSources().get(0);
        assertEquals("src-inc-salary", salary.getSourceId());
        assertEquals(new BigDecimal("55000.00"), salary.getTotalAmount());
        assertEquals(new BigDecimal("78.57"), salary.getSharePercent());

        SourceBreakdownDto freelance = decSources.getIncomeSources().get(1);
        assertEquals("src-inc-freelance", freelance.getSourceId());
        assertEquals(new BigDecimal("15000.00"), freelance.getTotalAmount());
        assertEquals(new BigDecimal("21.43"), freelance.getSharePercent());
    }

    @Test
    void invalidAnchorFormatThrowsIllegalArgumentException() {
        assertThrows(IllegalArgumentException.class,
                () -> reportService.getOverallReport(
                        ReportPeriod.MONTHLY, "2026/12", true, HalfYearMode.CALENDAR_HALF));
    }
}
