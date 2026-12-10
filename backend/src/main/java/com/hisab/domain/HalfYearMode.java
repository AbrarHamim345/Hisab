package com.hisab.domain;

/**
 * Controls how a 6-month ({@link ReportPeriod#HALF_YEARLY}) window is anchored.
 */
public enum HalfYearMode {
    /** Standard calendar half-year: H1 (Jan-Jun) or H2 (Jul-Dec). */
    CALENDAR_HALF,
    /** Rolling 6-month window ending on the anchor month (anchor-5m through anchor). */
    ROLLING
}
