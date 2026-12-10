package com.hisab.dto;

import com.hisab.domain.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Read representation of a {@code Transaction} enriched with source, sub-category, and polymorphic impact.
 */
public class TransactionDto {

    private String id;
    private BigDecimal amount;
    private LocalDate date;
    private String note;
    private String sourceId;
    private String sourceName;
    private String subCategoryId;
    private String subCategoryName;
    private TransactionType type;
    private String entryCategory;
    private BigDecimal impactAmount;

    public TransactionDto() {
    }

    public TransactionDto(
            String id,
            BigDecimal amount,
            LocalDate date,
            String note,
            String sourceId,
            String sourceName,
            String subCategoryId,
            String subCategoryName,
            TransactionType type,
            String entryCategory,
            BigDecimal impactAmount) {
        this.id = id;
        this.amount = amount;
        this.date = date;
        this.note = note;
        this.sourceId = sourceId;
        this.sourceName = sourceName;
        this.subCategoryId = subCategoryId;
        this.subCategoryName = subCategoryName;
        this.type = type;
        this.entryCategory = entryCategory;
        this.impactAmount = impactAmount;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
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

    public String getSourceName() {
        return sourceName;
    }

    public void setSourceName(String sourceName) {
        this.sourceName = sourceName;
    }

    public String getSubCategoryId() {
        return subCategoryId;
    }

    public void setSubCategoryId(String subCategoryId) {
        this.subCategoryId = subCategoryId;
    }

    public String getSubCategoryName() {
        return subCategoryName;
    }

    public void setSubCategoryName(String subCategoryName) {
        this.subCategoryName = subCategoryName;
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        this.type = type;
    }

    public String getEntryCategory() {
        return entryCategory;
    }

    public void setEntryCategory(String entryCategory) {
        this.entryCategory = entryCategory;
    }

    public BigDecimal getImpactAmount() {
        return impactAmount;
    }

    public void setImpactAmount(BigDecimal impactAmount) {
        this.impactAmount = impactAmount;
    }
}
