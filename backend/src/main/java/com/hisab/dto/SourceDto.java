package com.hisab.dto;

import com.hisab.domain.SourceKind;
import java.math.BigDecimal;
import java.util.List;

/**
 * Read representation of a {@code Source} with aggregated sub-categories, entry count, and total amount.
 */
public class SourceDto {

    private String id;
    private String name;
    private SourceKind kind;
    private String description;
    private int entryCount;
    private BigDecimal totalAmount;
    private List<SubCategoryDto> subCategories;

    public SourceDto() {
    }

    public SourceDto(
            String id,
            String name,
            SourceKind kind,
            String description,
            int entryCount,
            BigDecimal totalAmount,
            List<SubCategoryDto> subCategories) {
        this.id = id;
        this.name = name;
        this.kind = kind;
        this.description = description;
        this.entryCount = entryCount;
        this.totalAmount = totalAmount;
        this.subCategories = subCategories;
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

    public List<SubCategoryDto> getSubCategories() {
        return subCategories;
    }

    public void setSubCategories(List<SubCategoryDto> subCategories) {
        this.subCategories = subCategories;
    }
}
