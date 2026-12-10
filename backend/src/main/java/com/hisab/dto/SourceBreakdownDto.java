package com.hisab.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.hisab.domain.Reportable;
import com.hisab.domain.SourceKind;
import java.math.BigDecimal;
import java.util.List;

/**
 * Per-source aggregated share within a reporting window, including nested sub-category breakdowns.
 */
public class SourceBreakdownDto implements Reportable {

    private String sourceId;
    private String sourceName;
    private SourceKind kind;
    private String description;
    private int entryCount;
    private BigDecimal totalAmount;
    private BigDecimal sharePercent;
    private List<SubCategoryBreakdownDto> subCategories;

    public SourceBreakdownDto() {
    }

    public SourceBreakdownDto(
            String sourceId,
            String sourceName,
            SourceKind kind,
            String description,
            int entryCount,
            BigDecimal totalAmount,
            BigDecimal sharePercent,
            List<SubCategoryBreakdownDto> subCategories) {
        this.sourceId = sourceId;
        this.sourceName = sourceName;
        this.kind = kind;
        this.description = description;
        this.entryCount = entryCount;
        this.totalAmount = totalAmount;
        this.sharePercent = sharePercent;
        this.subCategories = subCategories;
    }

    @JsonIgnore
    @Override
    public BigDecimal getReportTotal() {
        return kind == SourceKind.EXPENSE ? totalAmount.negate() : totalAmount;
    }

    @JsonIgnore
    @Override
    public String getReportLabel() {
        return sourceName + " (" + kind.name() + ")";
    }

    @JsonIgnore
    @Override
    public String getReportSummary() {
        return String.format("%s | %d entries | ৳%s (%s%%)",
                getReportLabel(),
                entryCount,
                totalAmount.toPlainString(),
                sharePercent.toPlainString());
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

    public BigDecimal getSharePercent() {
        return sharePercent;
    }

    public void setSharePercent(BigDecimal sharePercent) {
        this.sharePercent = sharePercent;
    }

    public List<SubCategoryBreakdownDto> getSubCategories() {
        return subCategories;
    }

    public void setSubCategories(List<SubCategoryBreakdownDto> subCategories) {
        this.subCategories = subCategories;
    }
}
