package com.hisab.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Concrete {@link Transaction} representing a negative expense outflow (ব্যয়).
 */
public class ExpenseEntry extends Transaction {

    /**
     * Creates an {@code ExpenseEntry} with an explicit or auto-generated ID.
     *
     * @param id       transaction ID (generated when {@code null} or blank)
     * @param amount   strictly positive BDT amount
     * @param date     transaction date
     * @param note     optional description
     * @param sourceId owning {@link Source} identifier
     */
    public ExpenseEntry(String id, BigDecimal amount, LocalDate date, String note, String sourceId) {
        super(id, amount, date, note, sourceId, TransactionType.EXPENSE);
    }

    /**
     * Creates a new {@code ExpenseEntry} with a generated UUID.
     *
     * @param amount   strictly positive BDT amount
     * @param date     transaction date
     * @param note     optional description
     * @param sourceId owning {@link Source} identifier
     */
    public ExpenseEntry(BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(null, amount, date, note, sourceId);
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
