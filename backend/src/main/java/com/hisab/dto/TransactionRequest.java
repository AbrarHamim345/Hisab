package com.hisab.dto;

import com.hisab.domain.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request body for creating or updating a {@code Transaction}.
 */
public class TransactionRequest {

    private BigDecimal amount;
    private LocalDate date;
    private String note;
    private String sourceId;
    private String subCategoryId;
    private TransactionType type;

    public TransactionRequest() {
    }

    public TransactionRequest(
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String subCategoryId,
            TransactionType type) {
        this.amount = amount;
        this.date = date;
        this.note = note;
        this.sourceId = sourceId;
        this.subCategoryId = subCategoryId;
        this.type = type;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public String getSourceId() {
        return sourceId;
    }

    public void setSourceId(String sourceId) {
        this.sourceId = sourceId;
    }

    public String getSubCategoryId() {
        return subCategoryId;
    }

    public void setSubCategoryId(String subCategoryId) {
        this.subCategoryId = subCategoryId;
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        this.type = type;
    }
}
