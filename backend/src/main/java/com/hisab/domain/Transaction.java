package com.hisab.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

/**
 * Abstract base entity representing a single financial transaction in the Hisab ledger.
 * <p>
 * Demonstrates abstraction, encapsulation with strict invariant validation,
 * and polymorphism via {@link #getImpactAmount()}, {@link #getEntryCategory()},
 * and the {@link Reportable} interface.
 */
public abstract class Transaction implements Reportable {

    private String id;
    private BigDecimal amount;
    private LocalDate date;
    private String note;
    private String sourceId;
    private TransactionType type;

    /**
     * Constructs a validated transaction instance.
     *
     * @param id       unique identifier; generated if {@code null} or blank
     * @param amount   strictly positive BDT amount
     * @param date     transaction calendar date (required)
     * @param note     optional descriptive note
     * @param sourceId owning {@link Source} identifier (required)
     * @param type     transaction direction (required)
     */
    protected Transaction(
            String id,
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            TransactionType type) {
        this.id = (id == null || id.isBlank()) ? UUID.randomUUID().toString() : id.trim();
        setAmount(amount);
        setDate(date);
        setNote(note);
        setSourceId(sourceId);
        setTypeInternal(type);
    }

    /**
     * Returns the signed ledger impact of this transaction
     * ({@code +amount} for income, {@code -amount} for expense).
     *
     * @return signed impact amount
     */
    public abstract BigDecimal getImpactAmount();

    /**
     * Returns the human-readable category label for this transaction subtype.
     *
     * @return entry category label
     */
    public abstract String getEntryCategory();

    @Override
    public BigDecimal getReportTotal() {
        return getImpactAmount();
    }

    @Override
    public String getReportLabel() {
        return note.isEmpty() ? getEntryCategory() : getEntryCategory() + ": " + note;
    }

    @Override
    public String getReportSummary() {
        String noteDisplay = note.isEmpty() ? "-" : note;
        return String.format("%s | %s | %s | ৳%s",
                date,
                getEntryCategory(),
                noteDisplay,
                getImpactAmount().toPlainString());
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Transaction ID must not be blank");
        }
        this.id = id.trim();
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Transaction amount must be greater than zero");
        }
        this.amount = amount.setScale(2, RoundingMode.HALF_UP);
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("Transaction date is required");
        }
        this.date = date;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = (note == null) ? "" : note.trim();
    }

    public String getSourceId() {
        return sourceId;
    }

    public void setSourceId(String sourceId) {
        if (sourceId == null || sourceId.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        this.sourceId = sourceId.trim();
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        setTypeInternal(type);
    }

    private void setTypeInternal(TransactionType type) {
        if (type == null) {
            throw new IllegalArgumentException("Transaction type is required");
        }
        this.type = type;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Transaction other)) {
            return false;
        }
        return Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
