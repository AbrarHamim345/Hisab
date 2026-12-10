package com.hisab.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.hisab.domain.BalanceStatus;
import com.hisab.domain.HalfYearMode;
import com.hisab.domain.ReportPeriod;
import com.hisab.domain.Reportable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Overall period summary report including rollover math and monthly timeline buckets.
 */
public class OverallReportDto implements Reportable {

    private ReportPeriod period;
    private HalfYearMode halfYearMode;
    private String anchor;
    private LocalDate startDate;
    private LocalDate endDate;
    private String label;
    private boolean includeRollover;
    private BigDecimal openingCarryForward;
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal periodNet;
    private BigDecimal closingBalance;
    private BalanceStatus status;
    private List<MonthBucketDto> periodBuckets;
    private List<MonthBucketDto> rolloverTimeline;

    public OverallReportDto() {
    }

    public OverallReportDto(
            ReportPeriod period,
            HalfYearMode halfYearMode,
            String anchor,
            LocalDate startDate,
            LocalDate endDate,
            String label,
            boolean includeRollover,
            BigDecimal openingCarryForward,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal periodNet,
            BigDecimal closingBalance,
            BalanceStatus status,
            List<MonthBucketDto> periodBuckets,
            List<MonthBucketDto> rolloverTimeline) {
        this.period = period;
        this.halfYearMode = halfYearMode;
        this.anchor = anchor;
        this.startDate = startDate;
        this.endDate = endDate;
        this.label = label;
        this.includeRollover = includeRollover;
        this.openingCarryForward = openingCarryForward;
        this.totalIncome = totalIncome;
        this.totalExpense = totalExpense;
        this.periodNet = periodNet;
        this.closingBalance = closingBalance;
        this.status = status;
        this.periodBuckets = periodBuckets;
        this.rolloverTimeline = rolloverTimeline;
    }

    @JsonIgnore
    @Override
    public BigDecimal getReportTotal() {
        return closingBalance;
    }

    @JsonIgnore
    @Override
    public String getReportLabel() {
        return label;
    }

    @JsonIgnore
    @Override
    public String getReportSummary() {
        return String.format("%s | Income ৳%s | Expense ৳%s | Closing ৳%s (%s)",
                label,
                totalIncome.toPlainString(),
                totalExpense.toPlainString(),
                closingBalance.toPlainString(),
                status);
    }

    public ReportPeriod getPeriod() {
        return period;
    }

    public void setPeriod(ReportPeriod period) {
        this.period = period;
    }

    public HalfYearMode getHalfYearMode() {
        return halfYearMode;
    }

    public void setHalfYearMode(HalfYearMode halfYearMode) {
        this.halfYearMode = halfYearMode;
    }

    public String getAnchor() {
        return anchor;
    }

    public void setAnchor(String anchor) {
        this.anchor = anchor;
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

    public BigDecimal getPeriodNet() {
        return periodNet;
    }

    public void setPeriodNet(BigDecimal periodNet) {
        this.periodNet = periodNet;
    }

    public BigDecimal getClosingBalance() {
        return closingBalance;
    }

    public void setClosingBalance(BigDecimal closingBalance) {
        this.closingBalance = closingBalance;
    }

    public BalanceStatus getStatus() {
        return status;
    }

    public void setStatus(BalanceStatus status) {
        this.status = status;
    }

    public List<MonthBucketDto> getPeriodBuckets() {
        return periodBuckets;
    }

    public void setPeriodBuckets(List<MonthBucketDto> periodBuckets) {
        this.periodBuckets = periodBuckets;
    }

    public List<MonthBucketDto> getRolloverTimeline() {
        return rolloverTimeline;
    }

    public void setRolloverTimeline(List<MonthBucketDto> rolloverTimeline) {
        this.rolloverTimeline = rolloverTimeline;
    }
}
