package com.hisab.controller;

import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.dto.OverallReportDto;
import com.hisab.service.LedgerService;
import com.hisab.service.ReportService;
import java.time.YearMonth;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Optional demo-seed and clear-all endpoints for ledger administration.
 */
@RestController
@RequestMapping("/api/demo")
public class DemoController {

    private final LedgerService ledgerService;
    private final ReportService reportService;

    public DemoController(LedgerService ledgerService, ReportService reportService) {
        this.ledgerService = ledgerService;
        this.reportService = reportService;
    }

    @PostMapping("/reset")
    public OverallReportDto resetDemo() {
        ledgerService.resetDemoData();
        return reportService.getOverallReport(
                ReportPeriod.HALF_YEARLY,
                "2026-12",
                true,
                HalfYearMode.CALENDAR_HALF);
    }

    @PostMapping("/clear")
    public OverallReportDto clearAllPost(@RequestParam(required = false) String anchor) {
        return clearLedger(anchor);
    }

    @DeleteMapping("/clear")
    public OverallReportDto clearAllDelete(@RequestParam(required = false) String anchor) {
        return clearLedger(anchor);
    }

    private OverallReportDto clearLedger(String anchor) {
        ledgerService.clearAllData();
        String targetAnchor = (anchor == null || anchor.isBlank()) ? YearMonth.now().toString() : anchor;
        return reportService.getOverallReport(
                ReportPeriod.MONTHLY,
                targetAnchor,
                true,
                HalfYearMode.CALENDAR_HALF);
    }
}
