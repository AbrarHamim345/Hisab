package com.hisab.dto;

import java.math.BigDecimal;

/**
 * Read representation of a {@link com.hisab.domain.SubCategory} aggregated under a {@code Source}.
 */
public class SubCategoryDto {

    private String id;
    private String name;
    private String sourceId;
    private String description;
    private int entryCount;
    private BigDecimal totalAmount;

    public SubCategoryDto() {
    }

    public SubCategoryDto(
            String id,
            String name,
            String sourceId,
            String description,
            int entryCount,
            BigDecimal totalAmount) {
        this.id = id;
        this.name = name;
        this.sourceId = sourceId;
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

    public String getSourceId() {
        return sourceId;
    }

    public void setSourceId(String sourceId) {
        this.sourceId = sourceId;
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
