package com.hisab.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Concrete {@link Transaction} representing a positive income inflow (আয়).
 */
public class IncomeEntry extends Transaction {

    /**
     * Creates an {@code IncomeEntry} with explicit sub-category metadata.
     */
    public IncomeEntry(
            String id,
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String subCategoryId,
            String subCategoryName) {
        super(id, amount, date, note, sourceId, subCategoryId, subCategoryName, TransactionType.INCOME);
    }

    /**
     * Creates an {@code IncomeEntry} with an explicit or auto-generated ID and default sub-category.
     */
    public IncomeEntry(String id, BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(id, amount, date, note, sourceId, null, null);
    }

    /**
     * Creates a new {@code IncomeEntry} with a generated UUID and explicit sub-category.
     */
    public IncomeEntry(
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String subCategoryId,
            String subCategoryName) {
        this(null, amount, date, note, sourceId, subCategoryId, subCategoryName);
    }

    /**
     * Creates a new {@code IncomeEntry} with a generated UUID and default sub-category.
     */
    public IncomeEntry(BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(null, amount, date, note, sourceId, null, null);
    }

    @Override
    public BigDecimal getImpactAmount() {
        return getAmount();
    }

    @Override
    public String getEntryCategory() {
        return "Income Inflow";
    }

    @Override
    public BigDecimal getReportTotal() {
        return getAmount();
    }

    @Override
    public void setType(TransactionType type) {
        if (type != TransactionType.INCOME) {
            throw new IllegalArgumentException("IncomeEntry must have TransactionType.INCOME");
        }
        super.setType(type);
    }
}
