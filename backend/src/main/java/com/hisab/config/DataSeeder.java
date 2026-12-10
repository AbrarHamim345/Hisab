package com.hisab.config;

import com.hisab.domain.ExpenseEntry;
import com.hisab.domain.IncomeEntry;
import com.hisab.domain.Source;
import com.hisab.domain.SourceKind;
import com.hisab.domain.SubCategory;
import com.hisab.domain.Transaction;
import com.hisab.repository.LedgerRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Seeds the repository on startup (when empty and enabled) and provides a reusable
 * curated Jul 2026 - Dec 2026 BDT dataset with sub-categories for {@code POST /api/demo/reset}.
 * <p>
 * Preserves the exact monthly surplus (উদ্বৃত্ত) and deficit (ঘাটতি) rollover totals.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final LedgerRepository ledgerRepository;
    private final StorageProperties storageProperties;

    public DataSeeder(LedgerRepository ledgerRepository, StorageProperties storageProperties) {
        this.ledgerRepository = ledgerRepository;
        this.storageProperties = storageProperties;
    }

    @Override
    public void run(String... args) {
        if (storageProperties.isSeedOnEmpty() && ledgerRepository.isEmpty()) {
            seedRepository();
        }
    }

    /**
     * Replaces the repository contents with the curated 6-month BDT demonstration dataset.
     */
    public void seedRepository() {
        ledgerRepository.replaceAll(createSeedSources(), createSeedTransactions());
    }

    public List<Source> createSeedSources() {
        Source salary = new Source(
                "src-inc-salary",
                "Salary & Stipend",
                SourceKind.INCOME,
                "Monthly base salary and stipend inflows");
        salary.addSubCategory(new SubCategory("sub-sal-base", "Base Salary", salary.getId(), "Regular monthly payroll"));
        salary.addSubCategory(new SubCategory("sub-sal-bonus", "Bonus & Allowance", salary.getId(), "Performance & festival allowances"));

        Source freelance = new Source(
                "src-inc-freelance",
                "Freelance & Tuition",
                SourceKind.INCOME,
                "Consulting sprints, tutoring, and project retainers");
        freelance.addSubCategory(new SubCategory("sub-fre-gigs", "Web/Embedded Gigs", freelance.getId(), "Full-stack and embedded freelance sprints"));
        freelance.addSubCategory(new SubCategory("sub-fre-tuition", "Home Tuition", freelance.getId(), "Private tutoring and lab mentoring"));
        freelance.addSubCategory(new SubCategory("sub-fre-workshops", "Workshops", freelance.getId(), "Technical bootcamps and OOP sessions"));

        Source rent = new Source(
                "src-exp-rent",
                "House Rent & Utilities",
                SourceKind.EXPENSE,
                "Apartment rent, DESCO electricity, WASA, and fiber internet");
        rent.addSubCategory(new SubCategory("sub-rent-flat", "Apartment Rent", rent.getId(), "Monthly flat lease"));
        rent.addSubCategory(new SubCategory("sub-rent-util", "Electricity & WASA", rent.getId(), "Power, water, gas, and fiber"));

        Source groceries = new Source(
                "src-exp-groceries",
                "Groceries & Dining",
                SourceKind.EXPENSE,
                "Weekly bazaar, kitchen essentials, snacks, and dining out");
        groceries.addSubCategory(new SubCategory("sub-groc-bazar", "Groceries", groceries.getId(), "Monthly and weekly bazar"));
        groceries.addSubCategory(new SubCategory("sub-groc-snacks", "Snacks & Tea", groceries.getId(), "Tea, coffee, and evening snacks"));
        groceries.addSubCategory(new SubCategory("sub-groc-dining", "Mess/Lunch", groceries.getId(), "Campus lunch and family dinners"));

        Source transport = new Source(
                "src-exp-transport",
                "Transport & Health",
                SourceKind.EXPENSE,
                "Dhaka Metro, CNG, pharmacy, and clinic visits");
        transport.addSubCategory(new SubCategory("sub-tr-commute", "Metro & Commute", transport.getId(), "MRT pass, CNG, and intercity bus"));
        transport.addSubCategory(new SubCategory("sub-tr-health", "Medical & Pharmacy", transport.getId(), "Clinic checkups and medicine"));

        return List.of(salary, freelance, rent, groceries, transport);
    }

    public List<Transaction> createSeedTransactions() {
        return List.of(
                // July 2026: Income 67,000 | Expense 42,000 | Closing +25,000 (SURPLUS)
                new IncomeEntry("tx-202607-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 7, 2), "July monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new IncomeEntry("tx-202607-02", new BigDecimal("12000.00"),
                        LocalDate.of(2026, 7, 18), "Java REST tutoring batch",
                        "src-inc-freelance", "sub-fre-tuition", "Home Tuition"),
                new ExpenseEntry("tx-202607-03", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 7, 5), "July flat rent and utilities",
                        "src-exp-rent", "sub-rent-flat", "Apartment Rent"),
                new ExpenseEntry("tx-202607-04", new BigDecimal("14500.00"),
                        LocalDate.of(2026, 7, 14), "Monthly bazaar and groceries",
                        "src-exp-groceries", "sub-groc-bazar", "Groceries"),
                new ExpenseEntry("tx-202607-05", new BigDecimal("5500.00"),
                        LocalDate.of(2026, 7, 24), "Metro card top-up and pharmacy",
                        "src-exp-transport", "sub-tr-commute", "Metro & Commute"),

                // August 2026: Opening +25,000 | Income 63,000 | Expense 47,000 | Closing +41,000 (SURPLUS)
                new IncomeEntry("tx-202608-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 8, 2), "August monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new IncomeEntry("tx-202608-02", new BigDecimal("8000.00"),
                        LocalDate.of(2026, 8, 20), "Weekend OOP workshop",
                        "src-inc-freelance", "sub-fre-workshops", "Workshops"),
                new ExpenseEntry("tx-202608-03", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 8, 5), "August flat rent and DESCO",
                        "src-exp-rent", "sub-rent-util", "Electricity & WASA"),
                new ExpenseEntry("tx-202608-04", new BigDecimal("16000.00"),
                        LocalDate.of(2026, 8, 16), "Groceries and family dinner",
                        "src-exp-groceries", "sub-groc-dining", "Mess/Lunch"),
                new ExpenseEntry("tx-202608-05", new BigDecimal("9000.00"),
                        LocalDate.of(2026, 8, 25), "Commute pass and eye checkup",
                        "src-exp-transport", "sub-tr-health", "Medical & Pharmacy"),

                // September 2026: Opening +41,000 | Income 55,000 | Expense 108,000 | Closing -12,000 (DEFICIT)
                new IncomeEntry("tx-202609-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 9, 2), "September monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new ExpenseEntry("tx-202609-02", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 9, 5), "September flat rent and utilities",
                        "src-exp-rent", "sub-rent-flat", "Apartment Rent"),
                new ExpenseEntry("tx-202609-03", new BigDecimal("28000.00"),
                        LocalDate.of(2026, 9, 12), "Festival groceries and hosting",
                        "src-exp-groceries", "sub-groc-bazar", "Groceries"),
                new ExpenseEntry("tx-202609-04", new BigDecimal("58000.00"),
                        LocalDate.of(2026, 9, 21), "Emergency dental care and family travel",
                        "src-exp-transport", "sub-tr-health", "Medical & Pharmacy"),

                // October 2026: Opening -12,000 | Income 65,000 | Expense 61,000 | Net +4,000 | Closing -8,000 (DEFICIT)
                new IncomeEntry("tx-202610-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 10, 2), "October monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new IncomeEntry("tx-202610-02", new BigDecimal("10000.00"),
                        LocalDate.of(2026, 10, 19), "Freelance UI audit",
                        "src-inc-freelance", "sub-fre-gigs", "Web/Embedded Gigs"),
                new ExpenseEntry("tx-202610-03", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 10, 5), "October flat rent and utilities",
                        "src-exp-rent", "sub-rent-flat", "Apartment Rent"),
                new ExpenseEntry("tx-202610-04", new BigDecimal("20000.00"),
                        LocalDate.of(2026, 10, 15), "Pantry restock and dining",
                        "src-exp-groceries", "sub-groc-snacks", "Snacks & Tea"),
                new ExpenseEntry("tx-202610-05", new BigDecimal("19000.00"),
                        LocalDate.of(2026, 10, 26), "Clinic follow-up and intercity travel",
                        "src-exp-transport", "sub-tr-health", "Medical & Pharmacy"),

                // November 2026: Opening -8,000 | Income 75,000 | Expense 43,000 | Closing +24,000 (SURPLUS)
                new IncomeEntry("tx-202611-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 11, 2), "November monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new IncomeEntry("tx-202611-02", new BigDecimal("20000.00"),
                        LocalDate.of(2026, 11, 17), "Backend API freelance sprint",
                        "src-inc-freelance", "sub-fre-gigs", "Web/Embedded Gigs"),
                new ExpenseEntry("tx-202611-03", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 11, 5), "November flat rent and utilities",
                        "src-exp-rent", "sub-rent-flat", "Apartment Rent"),
                new ExpenseEntry("tx-202611-04", new BigDecimal("15000.00"),
                        LocalDate.of(2026, 11, 14), "Monthly groceries",
                        "src-exp-groceries", "sub-groc-bazar", "Groceries"),
                new ExpenseEntry("tx-202611-05", new BigDecimal("6000.00"),
                        LocalDate.of(2026, 11, 23), "Daily commute and meds",
                        "src-exp-transport", "sub-tr-commute", "Metro & Commute"),

                // December 2026: Opening +24,000 | Income 70,000 | Expense 48,000 | Closing +46,000 (SURPLUS)
                new IncomeEntry("tx-202612-01", new BigDecimal("55000.00"),
                        LocalDate.of(2026, 12, 2), "December monthly salary",
                        "src-inc-salary", "sub-sal-base", "Base Salary"),
                new IncomeEntry("tx-202612-02", new BigDecimal("15000.00"),
                        LocalDate.of(2026, 12, 22), "Year-end freelance retainer",
                        "src-inc-freelance", "sub-fre-gigs", "Web/Embedded Gigs"),
                new ExpenseEntry("tx-202612-03", new BigDecimal("22000.00"),
                        LocalDate.of(2026, 12, 5), "December flat rent and utilities",
                        "src-exp-rent", "sub-rent-flat", "Apartment Rent"),
                new ExpenseEntry("tx-202612-04", new BigDecimal("18000.00"),
                        LocalDate.of(2026, 12, 18), "Winter groceries and dinner",
                        "src-exp-groceries", "sub-groc-dining", "Mess/Lunch"),
                new ExpenseEntry("tx-202612-05", new BigDecimal("8000.00"),
                        LocalDate.of(2026, 12, 27), "Annual health screening and transport",
                        "src-exp-transport", "sub-tr-commute", "Metro & Commute")
        );
    }
}
