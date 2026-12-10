package com.hisab.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.hisab.domain.Reportable;
import java.math.BigDecimal;

/**
 * Per-sub-category breakdown nested inside a {@link SourceBreakdownDto}.
 */
public class SubCategoryBreakdownDto implements Reportable {

    private String subCategoryId;
    private String subCategoryName;
    private String description;
    private int entryCount;
    private BigDecimal totalAmount;
    private BigDecimal sharePercent;

    public SubCategoryBreakdownDto() {
    }

    public SubCategoryBreakdownDto(
            String subCategoryId,
            String subCategoryName,
            String description,
            int entryCount,
            BigDecimal totalAmount,
            BigDecimal sharePercent) {
        this.subCategoryId = subCategoryId;
        this.subCategoryName = subCategoryName;
        this.description = description;
        this.entryCount = entryCount;
        this.totalAmount = totalAmount;
        this.sharePercent = sharePercent;
    }

    @JsonIgnore
    @Override
    public BigDecimal getReportTotal() {
        return totalAmount;
    }

    @JsonIgnore
    @Override
    public String getReportLabel() {
        return subCategoryName;
    }

    @JsonIgnore
    @Override
    public String getReportSummary() {
        return String.format("%s | %d entries | ৳%s (%s%%)",
                subCategoryName,
                entryCount,
                totalAmount.toPlainString(),
                sharePercent.toPlainString());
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
}
