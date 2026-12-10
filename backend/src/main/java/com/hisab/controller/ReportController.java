package com.hisab.controller;

import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.domain.TransactionType;
import com.hisab.dto.EntryReportDto;
import com.hisab.dto.OverallReportDto;
import com.hisab.dto.SourceReportDto;
import com.hisab.service.CsvExportService;
import com.hisab.service.ReportService;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for Hisab financial reports (overall summary, source breakdown,
 * entry ledger, and RFC 4180 CSV export).
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private static final MediaType TEXT_CSV_UTF8 = new MediaType("text", "csv", StandardCharsets.UTF_8);

    private final ReportService reportService;
    private final CsvExportService csvExportService;

    public ReportController(ReportService reportService, CsvExportService csvExportService) {
        this.reportService = reportService;
        this.csvExportService = csvExportService;
    }

    @GetMapping("/summary")
    public OverallReportDto getSummary(
            @RequestParam(defaultValue = "MONTHLY") ReportPeriod period,
            @RequestParam(required = false) String anchor,
            @RequestParam(defaultValue = "true") boolean includeRollover,
            @RequestParam(defaultValue = "CALENDAR_HALF") HalfYearMode halfYearMode) {
        return reportService.getOverallReport(period, anchor, includeRollover, halfYearMode);
    }

    @GetMapping("/sources")
    public SourceReportDto getSourceReport(
            @RequestParam(defaultValue = "MONTHLY") ReportPeriod period,
            @RequestParam(required = false) String anchor,
            @RequestParam(defaultValue = "true") boolean includeRollover,
            @RequestParam(defaultValue = "CALENDAR_HALF") HalfYearMode halfYearMode) {
        return reportService.getSourceReport(period, anchor, includeRollover, halfYearMode);
    }

    @GetMapping("/entries")
    public EntryReportDto getEntryReport(
            @RequestParam(defaultValue = "MONTHLY") ReportPeriod period,
            @RequestParam(required = false) String anchor,
            @RequestParam(defaultValue = "CALENDAR_HALF") HalfYearMode halfYearMode,
            @RequestParam(required = false) String sourceId,
            @RequestParam(required = false) String subCategoryId,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) String search) {
        return reportService.getEntryReport(period, anchor, halfYearMode, sourceId, subCategoryId, type, search);
    }

    @GetMapping(value = "/entries/csv", produces = "text/csv")
    public ResponseEntity<byte[]> exportEntriesCsv(
            @RequestParam(defaultValue = "MONTHLY") ReportPeriod period,
            @RequestParam(required = false) String anchor,
            @RequestParam(defaultValue = "CALENDAR_HALF") HalfYearMode halfYearMode,
            @RequestParam(required = false) String sourceId,
            @RequestParam(required = false) String subCategoryId,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) String search) {
        String csvContent = csvExportService.exportEntriesCsv(
                period, anchor, halfYearMode, sourceId, subCategoryId, type, search);

        String resolvedAnchor = reportService.parseAnchor(anchor).toString();
        String filename = buildSafeCsvFilename(period, resolvedAnchor);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(TEXT_CSV_UTF8);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());

        return ResponseEntity.ok()
                .headers(headers)
                .body(csvContent.getBytes(StandardCharsets.UTF_8));
    }

    private static String buildSafeCsvFilename(ReportPeriod period, String resolvedAnchor) {
        String safePeriod = period.name().toLowerCase(Locale.ENGLISH).replaceAll("[^a-z0-9_-]", "-");
        String safeAnchor = resolvedAnchor.replaceAll("[^a-zA-Z0-9_-]", "-");
        return "hisab-entries-" + safePeriod + "-" + safeAnchor + ".csv";
    }
}
