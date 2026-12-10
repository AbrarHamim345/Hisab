package com.hisab.dto;

import com.hisab.domain.SourceKind;
import java.math.BigDecimal;

/**
 * Read representation of a {@code Source} with aggregated entry count and total amount.
 */
public class SourceDto {

    private String id;
    private String name;
    private SourceKind kind;
    private String description;
    private int entryCount;
    private BigDecimal totalAmount;

    public SourceDto() {
    }

    public SourceDto(
            String id,
            String name,
            SourceKind kind,
            String description,
            int entryCount,
            BigDecimal totalAmount) {
        this.id = id;
        this.name = name;
        this.kind = kind;
        this.description = description;
        this.entryCount = entryCount;
        this.totalAmount = totalAmount;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public SourceKind getKind() {
        return kind;
    }

    public void setKind(SourceKind kind) {
        this.kind = kind;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getEntryCount() {
        return entryCount;
    }

    public void setEntryCount(int entryCount) {
        this.entryCount = entryCount;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }
}
