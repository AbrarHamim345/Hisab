package com.hisab.dto;

import java.math.BigDecimal;

/**
 * Single calendar month bucket in a chronological rollover ledger timeline.
 */
public class MonthBucketDto {

    private String month;
    private String label;
    private BigDecimal openingCarryForward;
    private BigDecimal income;
    private BigDecimal expense;
    private BigDecimal periodNet;
    private BigDecimal closingBalance;

    public MonthBucketDto() {
    }

    public MonthBucketDto(
            String month,
            String label,
            BigDecimal openingCarryForward,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal periodNet,
            BigDecimal closingBalance) {
        this.month = month;
        this.label = label;
        this.openingCarryForward = openingCarryForward;
        this.income = income;
        this.expense = expense;
        this.periodNet = periodNet;
        this.closingBalance = closingBalance;
    }

    public String getMonth() {
        return month;
    }

    public void setMonth(String month) {
        this.month = month;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public BigDecimal getOpeningCarryForward() {
        return openingCarryForward;
    }

    public void setOpeningCarryForward(BigDecimal openingCarryForward) {
        this.openingCarryForward = openingCarryForward;
    }

    public BigDecimal getIncome() {
        return income;
    }

    public void setIncome(BigDecimal income) {
        this.income = income;
    }

    public BigDecimal getExpense() {
        return expense;
    }

    public void setExpense(BigDecimal expense) {
        this.expense = expense;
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
}
