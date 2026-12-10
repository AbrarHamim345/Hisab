package com.hisab.controller;

import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.dto.OverallReportDto;
import com.hisab.service.LedgerService;
import com.hisab.service.ReportService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Demo ledger reset endpoint restoring curated multi-month BDT seed data.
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
}
