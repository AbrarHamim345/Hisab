# Hisab — OOP Income & Expense Tracker with Carry-Forward Rollover

**Hisab** (`হিসাব`) is a full-stack personal and academic ledger monorepo built for an **Object-Oriented Programming (OOP)** university course evaluation. It pairs a **Java 21 / Spring Boot REST API** (`backend/`) showcasing strict OOP design with a **Vite + React + TypeScript + Tailwind CSS v4** frontend (`frontend/`) styled in a **Glassmorphic Light Theme** (White, Light Green, and Light Ash) and ready to deploy on **Vercel**.

---

## Repository Structure

```text
Hisab/
├── backend/                  # Java Spring Boot REST API + Maven Wrapper (mvnw)
│   ├── mvnw / mvnw.cmd       # Zero-install Maven Wrapper (Maven 3.9.9)
│   ├── pom.xml               # Spring Boot 3.5.0, Java 21 target, Jackson, JUnit 5
│   └── src/
│       ├── main/java/com/hisab/
│       │   ├── config/       # CorsConfig, StorageProperties, DataSeeder
│       │   ├── domain/       # Transaction, IncomeEntry, ExpenseEntry, Source, Reportable
│       │   ├── dto/          # Request/Response records & DTOs
│       │   ├── repository/   # LedgerRepository interface & JsonLedgerRepository
│       │   ├── service/      # LedgerService, ReportService, CsvExportService
│       │   └── controller/   # SourceController, TransactionController, ReportController, HealthController, DemoController
│       └── test/java/com/hisab/
│           ├── domain/DomainOopTest.java
│           ├── service/ReportServiceRolloverTest.java
│           └── controller/HisabApiIntegrationTest.java
├── frontend/                 # Vite + React + Tailwind v4 Glassmorphic SPA
│   ├── vercel.json           # SPA rewrite rule for Vercel deployment
│   ├── .env.example          # VITE_API_BASE_URL template
│   └── src/
│       ├── types/hisab.ts    # Shared domain & report interfaces
│       ├── lib/              # BDT currency, rollover engine, CSV export, API + localStorage fallback
│       ├── hooks/            # useHisabLedger, useHisabReports
│       └── components/       # Dashboard, Sources & Entries Manager, Reports Center
├── DESIGN.md                 # Design tokens & visual rationale (Glassmorphic Mint & Ash)
├── hisab-tracker.md          # Architecture & verification plan
└── README.md
```

---

## Core Java OOP Architecture (`backend/`)

All domain models live in `com.hisab.domain` with explicit private fields, validation, and Javadocs (no Lombok code generation, keeping encapsulation transparent for OOP review):

```mermaid
classDiagram
    class Reportable {
        <<interface>>
        +getReportTotal() BigDecimal
        +getReportLabel() String
        +getReportSummary() String
    }

    class Transaction {
        <<abstract>>
        -String id
        -BigDecimal amount
        -LocalDate date
        -String note
        -String sourceId
        -TransactionType type
        +getImpactAmount()* BigDecimal
        +getEntryCategory()* String
        +getReportTotal() BigDecimal
    }

    class IncomeEntry {
        +getImpactAmount() BigDecimal
        +getEntryCategory() String
    }

    class ExpenseEntry {
        +getImpactAmount() BigDecimal
        +getEntryCategory() String
    }

    class Source {
        -String id
        -String name
        -SourceKind kind
        -String description
        -List~Transaction~ transactions
        +getTransactions() List~Transaction~
        +addTransaction(Transaction) void
        +removeTransaction(String) boolean
        +getTotalAmount() BigDecimal
        +getReportTotal() BigDecimal
    }

    Reportable <|.. Transaction
    Reportable <|.. Source
    Transaction <|-- IncomeEntry
    Transaction <|-- ExpenseEntry
    Source "1" o-- "*" Transaction : aggregates
```

### OOP Pillars Demonstrated

1. **Abstraction & Inheritance (`Transaction`, `IncomeEntry`, `ExpenseEntry`):**
   - `Transaction` defines shared ledger attributes (`id`, `amount`, `date`, `note`, `sourceId`, `type`) and abstract contracts `getImpactAmount()` and `getEntryCategory()`.
   - `IncomeEntry` returns `+amount` (`"Income Inflow"`), while `ExpenseEntry` returns `-amount` (`"Expense Outflow"`).
2. **Encapsulation & Invariant Validation:**
   - Every domain field is `private`. Setters and constructors enforce domain rules — e.g., `amount == null || amount <= 0`, blank source names, or missing dates throw `IllegalArgumentException` (mapped to HTTP `400 Bad Request` by `GlobalExceptionHandler`).
   - `Source.getTransactions()` returns an unmodifiable defensive snapshot (`Collections.unmodifiableList(...)`) so callers cannot bypass `addTransaction(...)`.
3. **Polymorphism & Interfaces (`Reportable`):**
   - `Transaction`, `IncomeEntry`, `ExpenseEntry`, and `Source` implement `Reportable` (`getReportTotal()`, `getReportLabel()`, `getReportSummary()`), allowing `Source` and `ReportService` to compute totals polymorphically across mixed transaction instances.
4. **Composition / Aggregation (`Source -> List<Transaction>`):**
   - Each `Source` owns and validates its `List<Transaction>`, rejecting entries whose `sourceId` or `TransactionType` mismatches the `SourceKind` (`INCOME` vs `EXPENSE`).

---

## Monthly Carry-Forward (`উদ্বৃত্ত / ঘাটতি`) Rollover Math

`ReportService` computes balances chronologically from the earliest recorded transaction month through the requested period end:

$$\text{Closing Balance} = (\text{Previous Carry-Forward} + \text{Monthly Income}) - \text{Monthly Expense}$$

- **Surplus (`উদ্বৃত্ত`, positive closing balance):** Carries forward as a positive opening balance into the next month.
- **Deficit (`ঘাটতি`, negative closing balance):** Carries forward as a negative opening balance into the next month and offsets upcoming income.
- **Toggleable Rollover (`includeRollover`):** Toggle **Include Previous Rollover** ON or OFF across any period to compare raw period cashflow against cumulative carry-forward balance.
- **Supported Timeframes & Report Levels:**
  - **Monthly**, **6-Month (`CALENDAR_HALF`: Jan–Jun / Jul–Dec, or `ROLLING`: trailing 6 months)**, and **Yearly**.
  - **Overall Summary**, **Source-wise Breakdown** (with % shares), and **Entry-wise Ledger** (with search, filters, and CSV export).

---

## Running Locally

### 1. Run the Java Spring Boot Backend (`backend/`)

**Prerequisites:** Java 21+ (verified on JDK 26.0.2.1; uses Maven Wrapper so global Maven is optional).

```powershell
cd backend
.\mvnw.cmd test             # Run JUnit 5 + MockMvc tests
.\mvnw.cmd spring-boot:run  # Starts API on http://localhost:8080
```

Data persists atomically to `backend/data/hisab-ledger.json`, pre-seeded by `DataSeeder` with a realistic Jul–Dec 2026 BDT (`৳`) dataset containing both surplus (`উদ্বৃত্ত`) and deficit (`ঘাটতি`) months.

#### Key REST Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend health probe |
| `GET/POST` | `/api/sources` | List or create Income/Expense sources |
| `PUT/DELETE` | `/api/sources/{id}` | Update or remove a source |
| `GET/POST` | `/api/transactions` | Filter (`sourceId`, `type`, `from`, `to`, `search`) or add entries |
| `PUT/DELETE` | `/api/transactions/{id}` | Edit or delete an entry |
| `GET` | `/api/reports/summary` | Overall summary & monthly rollover timeline |
| `GET` | `/api/reports/sources` | Source-wise totals & share percentages |
| `GET` | `/api/reports/entries` | Filterable entry-wise report |
| `GET` | `/api/reports/entries/csv` | Formula-safe CSV download |
| `POST` | `/api/demo/reset` | Restore curated sample dataset |

### 2. Run the Vite + React Frontend (`frontend/`)

**Prerequisites:** Node.js 18+ (tested on Node.js v26.15.0).

```powershell
cd frontend
npm install
# Optional: copy .env.example to .env if connecting to local Java API
Copy-Item .env.example .env
npm run dev       # Starts Vite dev server (default http://localhost:5173)
npm test          # Runs Vitest rollover parity tests
npm run build     # Type-checks and builds production bundle into dist/
```

> **Offline / Demo Fallback Mode:** If `VITE_API_BASE_URL` is unset or the Java backend is offline, the frontend automatically runs in **Local Demo Mode** backed by `localStorage` with identical rollover math, sample seed data, CRUD mutations, and CSV export.

---

## Deploying `frontend/` to Vercel (from `AbrarHamim345/Hisab`)

1. Push this repository to `https://github.com/AbrarHamim345/Hisab.git` (`main` branch).
2. In the [Vercel Dashboard](https://vercel.com/new), click **Add New → Project** and import **`AbrarHamim345/Hisab`**.
3. Set **Root Directory** to `frontend`.
4. Confirm build settings (auto-detected via `frontend/vercel.json` and Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. *(Optional)* Add Environment Variable `VITE_API_BASE_URL` pointing to your deployed Java Spring Boot API URL (e.g., on Render/Railway/Fly.io). Leave it unset to deploy immediately in standalone `localStorage` Demo Mode.
6. Click **Deploy** — client-side routing rewrites are pre-configured in `frontend/vercel.json`.
