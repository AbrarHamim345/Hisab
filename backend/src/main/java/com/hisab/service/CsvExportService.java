package com.hisab.service;

import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.domain.TransactionType;
import com.hisab.dto.EntryReportDto;
import com.hisab.dto.TransactionDto;
import org.springframework.stereotype.Service;

/**
 * Generates RFC 4180 CSV exports for entry reports with spreadsheet formula-injection protection.
 */
@Service
public class CsvExportService {

    private final ReportService reportService;

    public CsvExportService(ReportService reportService) {
        this.reportService = reportService;
    }

    public String exportEntriesCsv(
            ReportPeriod period,
            String anchor,
            HalfYearMode halfYearMode,
            String sourceId,
            TransactionType type,
            String search) {
        return exportEntriesCsv(period, anchor, halfYearMode, sourceId, null, type, search);
    }

    /**
     * Exports filtered transactions as UTF-8 CSV including source and sub-category columns.
     */
    public String exportEntriesCsv(
            ReportPeriod period,
            String anchor,
            HalfYearMode halfYearMode,
            String sourceId,
            String subCategoryId,
            TransactionType type,
            String search) {
        EntryReportDto report = reportService.getEntryReport(
                period, anchor, halfYearMode, sourceId, subCategoryId, type, search);

        StringBuilder sb = new StringBuilder();
        sb.append("Date,Type,Category,Source,Sub Category,Note,Amount (BDT),Impact (BDT),Transaction ID\r\n");

        for (TransactionDto entry : report.getEntries()) {
            sb.append(escapeCsvText(entry.getDate().toString())).append(',');
            sb.append(escapeCsvText(entry.getType().name())).append(',');
            sb.append(escapeCsvText(entry.getEntryCategory())).append(',');
            sb.append(escapeCsvText(entry.getSourceName())).append(',');
            sb.append(escapeCsvText(entry.getSubCategoryName())).append(',');
            sb.append(escapeCsvText(entry.getNote())).append(',');
            sb.append(entry.getAmount().toPlainString()).append(',');
            sb.append(entry.getImpactAmount().toPlainString()).append(',');
            sb.append(escapeCsvText(entry.getId())).append("\r\n");
        }
        return sb.toString();
    }

    /**
     * Protects text cells against CSV/Excel formula injection ({@code =}, {@code +},
     * {@code -}, {@code @}, {@code \t}, {@code \r}) and applies RFC 4180 quoting.
     */
    public String escapeCsvText(String rawCell) {
        String value = (rawCell == null) ? "" : rawCell;
        if (!value.isEmpty() && isFormulaPrefix(value.charAt(0))) {
            value = "'" + value;
        }
        boolean needsQuotes = value.contains(",")
                || value.contains("\"")
                || value.contains("\n")
                || value.contains("\r");
        if (!needsQuotes) {
            return value;
        }
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private static boolean isFormulaPrefix(char ch) {
        return ch == '=' || ch == '+' || ch == '-' || ch == '@' || ch == '\t' || ch == '\r';
    }
}
