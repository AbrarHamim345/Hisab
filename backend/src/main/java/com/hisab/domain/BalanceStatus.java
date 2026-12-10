package com.hisab.domain;

/**
 * Represents the closing financial position of a period or ledger window.
 */
public enum BalanceStatus {
    /** Positive closing balance (উদ্বৃত্ত). */
    SURPLUS,
    /** Negative closing balance (ঘাটতি). */
    DEFICIT,
    /** Zero net closing balance. */
    BALANCED
}
