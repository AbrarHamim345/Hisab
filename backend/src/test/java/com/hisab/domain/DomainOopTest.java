package com.hisab.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class DomainOopTest {

    @Test
    void polymorphismAndReportableContractWorkAcrossTransactionSubtypes() {
        Transaction income = new IncomeEntry(
                "tx-inc-1",
                new BigDecimal("5000.5"),
                LocalDate.of(2026, 7, 2),
                "Monthly stipend",
                "src-inc");
        Transaction expense = new ExpenseEntry(
                "tx-exp-1",
                new BigDecimal("1250.25"),
                LocalDate.of(2026, 7, 3),
                "Groceries",
                "src-exp");

        assertEquals(new BigDecimal("5000.50"), income.getImpactAmount());
        assertEquals("Income Inflow", income.getEntryCategory());
        assertEquals(new BigDecimal("5000.50"), income.getReportTotal());
        assertEquals("Income Inflow: Monthly stipend", income.getReportLabel());
        assertTrue(income.getReportSummary().contains("৳5000.50"));

        assertEquals(new BigDecimal("-1250.25"), expense.getImpactAmount());
        assertEquals("Expense Outflow", expense.getEntryCategory());
        assertEquals(new BigDecimal("-1250.25"), expense.getReportTotal());
        assertEquals("Expense Outflow: Groceries", expense.getReportLabel());
        assertTrue(expense.getReportSummary().contains("৳-1250.25"));

        List<Reportable> reportables = List.of(income, expense);
        BigDecimal net = BigDecimal.ZERO;
        for (Reportable item : reportables) {
            net = net.add(item.getReportTotal());
        }
        assertEquals(new BigDecimal("3750.25"), net);
    }

    @Test
    void sourceAggregatesTransactionsAndProtectsInternalCollection() {
        Source salary = new Source("src-sal", "Salary", SourceKind.INCOME, "Primary job");
        IncomeEntry jul = new IncomeEntry("tx-1", new BigDecimal("55000"), LocalDate.of(2026, 7, 1), "Jul", "src-sal");
        IncomeEntry aug = new IncomeEntry("tx-2", new BigDecimal("12000"), LocalDate.of(2026, 8, 1), "Bonus", "src-sal");

        salary.addTransaction(jul);
        salary.addTransaction(aug);

        assertEquals(2, salary.getEntryCount());
        assertEquals(new BigDecimal("67000.00"), salary.getTotalAmount());
        assertEquals(new BigDecimal("67000.00"), salary.getReportTotal());
        assertEquals("Salary (INCOME)", salary.getReportLabel());
        assertTrue(salary.getReportSummary().contains("2 entries"));
        assertFalse(salary.getSubCategories().isEmpty());
        assertEquals(SubCategory.DEFAULT_NAME, salary.getSubCategories().get(0).getName());

        List<Transaction> snapshot = salary.getTransactions();
        assertThrows(UnsupportedOperationException.class, () -> snapshot.add(jul));

        assertTrue(salary.removeTransaction("tx-1"));
        assertFalse(salary.removeTransaction("missing"));
        assertEquals(1, salary.getEntryCount());
        assertEquals(new BigDecimal("12000.00"), salary.getTotalAmount());

        Source utilities = new Source("src-util", "Utilities", SourceKind.EXPENSE, "Bills");
        utilities.addTransaction(new ExpenseEntry("tx-3", new BigDecimal("4200"), LocalDate.of(2026, 7, 5), "DESCO", "src-util"));
        assertEquals(new BigDecimal("4200.00"), utilities.getTotalAmount());
        assertEquals(new BigDecimal("-4200.00"), utilities.getReportTotal());
    }

    @Test
    void invalidAmountsKindsAndOwnershipThrowIllegalArgumentException() {
        assertThrows(IllegalArgumentException.class,
                () -> new IncomeEntry(BigDecimal.ZERO, LocalDate.of(2026, 7, 1), "Zero", "src-1"));
        assertThrows(IllegalArgumentException.class,
                () -> new ExpenseEntry(new BigDecimal("-100"), LocalDate.of(2026, 7, 1), "Negative", "src-1"));
        assertThrows(IllegalArgumentException.class,
                () -> new IncomeEntry(null, LocalDate.of(2026, 7, 1), "Null", "src-1"));
        assertThrows(IllegalArgumentException.class,
                () -> new IncomeEntry(new BigDecimal("100"), null, "No date", "src-1"));
        assertThrows(IllegalArgumentException.class,
                () -> new IncomeEntry(new BigDecimal("100"), LocalDate.of(2026, 7, 1), "No source", " "));

        IncomeEntry income = new IncomeEntry("tx-i", new BigDecimal("100"), LocalDate.of(2026, 7, 1), "Ok", "src-inc");
        ExpenseEntry expense = new ExpenseEntry("tx-e", new BigDecimal("50"), LocalDate.of(2026, 7, 1), "Ok", "src-inc");
        assertThrows(IllegalArgumentException.class, () -> income.setType(TransactionType.EXPENSE));
        assertThrows(IllegalArgumentException.class, () -> expense.setType(TransactionType.INCOME));

        assertThrows(IllegalArgumentException.class, () -> new Source("  ", SourceKind.INCOME, "Blank name"));
        assertThrows(IllegalArgumentException.class, () -> new Source("Valid", null, "Null kind"));

        Source incomeSource = new Source("src-inc", "Income", SourceKind.INCOME, "Desc");
        assertThrows(IllegalArgumentException.class, () -> incomeSource.addTransaction(null));
        assertThrows(IllegalArgumentException.class, () -> incomeSource.addTransaction(expense));

        IncomeEntry wrongOwner = new IncomeEntry("tx-x", new BigDecimal("100"), LocalDate.of(2026, 7, 1), "Wrong", "other");
        assertThrows(IllegalArgumentException.class, () -> incomeSource.addTransaction(wrongOwner));

        incomeSource.addTransaction(income);
        IncomeEntry duplicateId = new IncomeEntry("tx-i", new BigDecimal("200"), LocalDate.of(2026, 7, 2), "Dup", "src-inc");
        assertThrows(IllegalArgumentException.class, () -> incomeSource.addTransaction(duplicateId));
        assertThrows(IllegalArgumentException.class, () -> incomeSource.setKind(SourceKind.EXPENSE));
    }

    @Test
    void subCategoryCompositionValidationAndReassignmentWork() {
        Source freelance = new Source("src-fre", "Freelance", SourceKind.INCOME, "Side projects");
        SubCategory web = new SubCategory("sub-web", "Web Gigs", "src-fre", "React and Spring APIs");
        SubCategory tuition = new SubCategory("sub-tut", "Home Tuition", "src-fre", "HSC tutoring");
        freelance.addSubCategory(web);
        freelance.addSubCategory(tuition);

        assertThrows(UnsupportedOperationException.class, () -> freelance.getSubCategories().add(web));
        assertThrows(IllegalArgumentException.class,
                () -> freelance.addSubCategory(new SubCategory("sub-other", "Other", "wrong-src", "")));
        assertThrows(IllegalStateException.class,
                () -> freelance.addSubCategory(new SubCategory("sub-dup", "web gigs", "src-fre", "")));

        IncomeEntry tx = new IncomeEntry(
                "tx-web-1",
                new BigDecimal("15000"),
                LocalDate.of(2026, 12, 1),
                "Portal gig",
                "src-fre",
                "sub-web",
                "Web Gigs");
        freelance.addTransaction(tx);

        IncomeEntry badSub = new IncomeEntry(
                "tx-bad-sub",
                new BigDecimal("500"),
                LocalDate.of(2026, 12, 2),
                "Bad",
                "src-fre",
                "non-existent-sub",
                "Ghost");
        assertThrows(IllegalArgumentException.class, () -> freelance.addTransaction(badSub));

        freelance.updateSubCategory("sub-web", "Web/Embedded Gigs", "Updated");
        assertEquals("Web/Embedded Gigs", freelance.getTransactions().get(0).getSubCategoryName());
        assertThrows(IllegalStateException.class, () -> freelance.removeSubCategory("sub-web"));

        SubCategory general = freelance.ensureDefaultSubCategory();
        freelance.reassignTransactionsSubCategory("sub-web", general);
        assertEquals(general.getId(), freelance.getTransactions().get(0).getSubCategoryId());
        assertTrue(freelance.removeSubCategory("sub-web"));
    }
}
