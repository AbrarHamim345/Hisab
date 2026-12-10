package com.hisab.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Concrete {@link Transaction} representing a positive income inflow (আয়).
 */
public class IncomeEntry extends Transaction {

    /**
     * Creates an {@code IncomeEntry} with an explicit or auto-generated ID.
     *
     * @param id       transaction ID (generated when {@code null} or blank)
     * @param amount   strictly positive BDT amount
     * @param date     transaction date
     * @param note     optional description
     * @param sourceId owning {@link Source} identifier
     */
    public IncomeEntry(String id, BigDecimal amount, LocalDate date, String note, String sourceId) {
        super(id, amount, date, note, sourceId, TransactionType.INCOME);
    }

    /**
     * Creates a new {@code IncomeEntry} with a generated UUID.
     *
     * @param amount   strictly positive BDT amount
     * @param date     transaction date
     * @param note     optional description
     * @param sourceId owning {@link Source} identifier
     */
    public IncomeEntry(BigDecimal amount, LocalDate date, String note, String sourceId) {
        this(null, amount, date, note, sourceId);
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
