package com.hisab.dto;

import com.hisab.domain.ReportPeriod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Entry-wise filterable ledger report within a reporting window.
 */
public class EntryReportDto {

    private ReportPeriod period;
    private LocalDate startDate;
    private LocalDate endDate;
    private String label;
    private int totalCount;
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal netAmount;
    private List<TransactionDto> entries;

    public EntryReportDto() {
    }

    public EntryReportDto(
            ReportPeriod period,
            LocalDate startDate,
            LocalDate endDate,
            String label,
            int totalCount,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal netAmount,
            List<TransactionDto> entries) {
        this.period = period;
        this.startDate = startDate;
        this.endDate = endDate;
        this.label = label;
        this.totalCount = totalCount;
        this.totalIncome = totalIncome;
        this.totalExpense = totalExpense;
        this.netAmount = netAmount;
        this.entries = entries;
    }

    public ReportPeriod getPeriod() {
        return period;
    }

    public void setPeriod(ReportPeriod period) {
        this.period = period;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public int getTotalCount() {
        return totalCount;
    }

    public void setTotalCount(int totalCount) {
        this.totalCount = totalCount;
    }

    public BigDecimal getTotalIncome() {
        return totalIncome;
    }

    public void setTotalIncome(BigDecimal totalIncome) {
        this.totalIncome = totalIncome;
    }

    public BigDecimal getTotalExpense() {
        return totalExpense;
    }

    public void setTotalExpense(BigDecimal totalExpense) {
        this.totalExpense = totalExpense;
    }

    public BigDecimal getNetAmount() {
        return netAmount;
    }

    public void setNetAmount(BigDecimal netAmount) {
        this.netAmount = netAmount;
    }

    public List<TransactionDto> getEntries() {
        return entries;
    }

    public void setEntries(List<TransactionDto> entries) {
        this.entries = entries;
    }
}
