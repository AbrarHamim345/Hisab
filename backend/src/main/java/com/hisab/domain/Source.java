package com.hisab.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Domain aggregate representing an income stream or expense category that owns
 * a collection of {@link Transaction} entries.
 * <p>
 * Demonstrates OOP Composition/Aggregation ({@code Source -> List<Transaction>}),
 * defensive copying via {@link Collections#unmodifiableList(List)}, and
 * polymorphic summarization via {@link Reportable}.
 */
public class Source implements Reportable {

    private String id;
    private String name;
    private SourceKind kind;
    private String description;
    private final List<Transaction> transactions;

    /**
     * Constructs a validated {@code Source} with an empty transaction collection.
     *
     * @param id          unique identifier; generated if {@code null} or blank
     * @param name        source display name (required)
     * @param kind        whether this source holds {@code INCOME} or {@code EXPENSE} entries
     * @param description optional descriptive notes
     */
    public Source(String id, String name, SourceKind kind, String description) {
        this.id = (id == null || id.isBlank()) ? UUID.randomUUID().toString() : id.trim();
        this.transactions = new ArrayList<>();
        setName(name);
        setKind(kind);
        setDescription(description);
    }

    /**
     * Constructs a new {@code Source} with a generated UUID.
     *
     * @param name        source display name (required)
     * @param kind        source kind ({@code INCOME} or {@code EXPENSE})
     * @param description optional descriptive notes
     */
    public Source(String name, SourceKind kind, String description) {
        this(null, name, kind, description);
    }

    /**
     * Returns an unmodifiable defensive view of the transactions belonging to this source.
     *
     * @return immutable list snapshot of transactions
     */
    public List<Transaction> getTransactions() {
        return Collections.unmodifiableList(new ArrayList<>(transactions));
    }

    /**
     * Adds a transaction to this source after enforcing ownership and type-compatibility invariants.
     *
     * @param transaction the transaction to attach
     * @throws IllegalArgumentException if {@code transaction} is null, has a mismatched
     *                                  {@code sourceId}, has an incompatible {@link TransactionType},
     *                                  or duplicates an existing transaction ID
     */
    public void addTransaction(Transaction transaction) {
        if (transaction == null) {
            throw new IllegalArgumentException("Transaction must not be null");
        }
        if (!this.id.equals(transaction.getSourceId())) {
            throw new IllegalArgumentException(
                    "Transaction sourceId '" + transaction.getSourceId()
                            + "' does not match Source id '" + this.id + "'");
        }
        if (!transaction.getType().name().equals(this.kind.name())) {
            throw new IllegalArgumentException(
                    "Transaction type " + transaction.getType()
                            + " is incompatible with Source kind " + this.kind);
        }
        for (Transaction existing : transactions) {
            if (existing.getId().equals(transaction.getId())) {
                throw new IllegalArgumentException(
                        "Duplicate transaction ID '" + transaction.getId() + "' in source '" + this.id + "'");
            }
        }
        transactions.add(transaction);
    }

    /**
     * Removes a transaction from this source by its identifier.
     *
     * @param txId transaction ID to remove
     * @return {@code true} if a matching transaction was found and removed
     */
    public boolean removeTransaction(String txId) {
        if (txId == null || txId.isBlank()) {
            throw new IllegalArgumentException("Transaction ID must not be blank");
        }
        Iterator<Transaction> iterator = transactions.iterator();
        while (iterator.hasNext()) {
            if (iterator.next().getId().equals(txId.trim())) {
                iterator.remove();
                return true;
            }
        }
        return false;
    }

    /**
     * Returns the number of transactions currently aggregated in this source.
     *
     * @return entry count
     */
    public int getEntryCount() {
        return transactions.size();
    }

    /**
     * Returns the non-negative sum of raw transaction amounts for this source.
     *
     * @return positive total magnitude in BDT
     */
    public BigDecimal getTotalAmount() {
        BigDecimal total = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (Transaction tx : transactions) {
            total = total.add(tx.getAmount());
        }
        return total;
    }

    /**
     * Polymorphically sums {@link Transaction#getImpactAmount()} across all aggregated entries.
     *
     * @return signed total impact ({@code +} for income sources, {@code -} for expense sources)
     */
    @Override
    public BigDecimal getReportTotal() {
        BigDecimal total = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (Transaction tx : transactions) {
            total = total.add(tx.getImpactAmount());
        }
        return total;
    }

    @Override
    public String getReportLabel() {
        return name + " (" + kind.name() + ")";
    }

    @Override
    public String getReportSummary() {
        return String.format("%s | %d entries | ৳%s",
                getReportLabel(),
                transactions.size(),
                getTotalAmount().toPlainString());
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Source ID must not be blank");
        }
        this.id = id.trim();
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Source name is required");
        }
        this.name = name.trim();
    }

    public SourceKind getKind() {
        return kind;
    }

    public void setKind(SourceKind kind) {
        if (kind == null) {
            throw new IllegalArgumentException("Source kind is required");
        }
        if (this.transactions != null && !this.transactions.isEmpty() && this.kind != kind) {
            throw new IllegalArgumentException(
                    "Cannot change source kind while transactions are attached");
        }
        this.kind = kind;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = (description == null) ? "" : description.trim();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Source other)) {
            return false;
        }
        return Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
