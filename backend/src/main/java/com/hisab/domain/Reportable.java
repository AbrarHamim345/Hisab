package com.hisab.domain;

import java.math.BigDecimal;

/**
 * Polymorphic contract for any domain or reporting element that can be
 * summarized in financial reports.
 */
public interface Reportable {

    /**
     * Returns the signed monetary total contributed by this reportable entity.
     *
     * @return monetary total (positive for inflows, negative for outflows, or net total)
     */
    BigDecimal getReportTotal();

    /**
     * Returns a concise human-readable label identifying this entity in reports.
     *
     * @return display label
     */
    String getReportLabel();

    /**
     * Returns a descriptive summary string for tabular or textual reporting.
     *
     * @return formatted summary text
     */
    String getReportSummary();
}
