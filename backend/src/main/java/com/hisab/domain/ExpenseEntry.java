package com.hisab.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Concrete {@link Transaction} representing a negative expense outflow (ব্যয়).
 */
public class ExpenseEntry extends Transaction {

    /**
     * Creates an {@code ExpenseEntry} with explicit sub-category metadata.
     */
    public ExpenseEntry(
            String id,
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String subCategoryId,
            String subCategoryName) {
        super(id, amount, date, note, sourceId, subCategoryId, subCategoryName, TransactionType.EXPENSE);
    }

    /**
     * Creates an {@code ExpenseEntry} with an explicit or auto-generated ID and default sub-category.
     */
    public ExpenseEntry(String id, BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(id, amount, date, note, sourceId, null, null);
    }

    /**
     * Creates a new {@code ExpenseEntry} with a generated UUID and explicit sub-category.
     */
    public ExpenseEntry(
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String subCategoryId,
            String subCategoryName) {
        this(null, amount, date, note, sourceId, subCategoryId, subCategoryName);
    }

    /**
     * Creates a new {@code ExpenseEntry} with a generated UUID and default sub-category.
     */
    public ExpenseEntry(BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(null, amount, date, note, sourceId, null, null);
    }

    @Override
    public BigDecimal getImpactAmount() {
        return getAmount().negate();
    }

    @Override
    public String getEntryCategory() {
        return "Expense Outflow";
    }

    @Override
    public BigDecimal getReportTotal() {
        return getAmount().negate();
    }

    @Override
    public void setType(TransactionType type) {
        if (type != TransactionType.EXPENSE) {
            throw new IllegalArgumentException("ExpenseEntry must have TransactionType.EXPENSE");
        }
        super.setType(type);
    }
}
