package com.hisab.dto;

import com.hisab.domain.ReportPeriod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Source-wise breakdown report splitting income and expense sources for a period.
 */
public class SourceReportDto {

    private ReportPeriod period;
    private LocalDate startDate;
    private LocalDate endDate;
    private String label;
    private boolean includeRollover;
    private BigDecimal openingCarryForward;
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal closingBalance;
    private List<SourceBreakdownDto> incomeSources;
    private List<SourceBreakdownDto> expenseSources;

    public SourceReportDto() {
    }

    public SourceReportDto(
            ReportPeriod period,
            LocalDate startDate,
            LocalDate endDate,
            String label,
            boolean includeRollover,
            BigDecimal openingCarryForward,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal closingBalance,
            List<SourceBreakdownDto> incomeSources,
            List<SourceBreakdownDto> expenseSources) {
        this.period = period;
        this.startDate = startDate;
        this.endDate = endDate;
        this.label = label;
        this.includeRollover = includeRollover;
        this.openingCarryForward = openingCarryForward;
        this.totalIncome = totalIncome;
        this.totalExpense = totalExpense;
        this.closingBalance = closingBalance;
        this.incomeSources = incomeSources;
        this.expenseSources = expenseSources;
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

    public boolean isIncludeRollover() {
        return includeRollover;
    }

    public void setIncludeRollover(boolean includeRollover) {
        this.includeRollover = includeRollover;
    }

    public BigDecimal getOpeningCarryForward() {
        return openingCarryForward;
    }

    public void setOpeningCarryForward(BigDecimal openingCarryForward) {
        this.openingCarryForward = openingCarryForward;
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

    public BigDecimal getClosingBalance() {
        return closingBalance;
    }

    public void setClosingBalance(BigDecimal closingBalance) {
        this.closingBalance = closingBalance;
    }

    public List<SourceBreakdownDto> getIncomeSources() {
        return incomeSources;
    }

    public void setIncomeSources(List<SourceBreakdownDto> incomeSources) {
        this.incomeSources = incomeSources;
    }

    public List<SourceBreakdownDto> getExpenseSources() {
        return expenseSources;
    }

    public void setExpenseSources(List<SourceBreakdownDto> expenseSources) {
        this.expenseSources = expenseSources;
    }
}
