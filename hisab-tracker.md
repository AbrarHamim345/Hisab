# Hisab — Full-Stack OOP Income & Expense Tracker Plan

## Overview

Build **Hisab** (`উদ্বৃত্ত / ঘাটতি` carry-forward ledger), a full-stack monorepo pairing a **Java Spring Boot REST API** (`backend/`) designed specifically to showcase clean, textbook Object-Oriented Programming principles for a university OOP course evaluation with a **Vite + React + Tailwind CSS** (`frontend/`) glassmorphic light-theme web application ready for Vercel deployment and offline/demo fallback via `localStorage`.

- **Repository Target:** `https://github.com/AbrarHamim345/Hisab.git`
- **Project Type:** WEB + BACKEND (Monorepo)
- **Primary Currency:** Bangladeshi Taka (`BDT`, `৳`)

---

## Success Criteria

1. **Strict Java OOP Architecture (`backend/`):**
   - Abstract base class `Transaction` (`id`, `amount`, `date`, `note`, `sourceId`, `type`) with abstract methods `getImpactAmount()` and `getEntryCategory()`.
   - Concrete subclasses `IncomeEntry` and `ExpenseEntry` with domain-specific behavior and encapsulated validation (`IllegalArgumentException` on invalid `amount <= 0` or missing fields).
   - Polymorphic interface `Reportable` implemented across domain/reporting structures (`Source`, `Transaction`, report summaries).
   - Composition/Aggregation in `Source` (`id`, `name`, `kind` = `INCOME` | `EXPENSE`, `description`, `List<Transaction>`).
   - Pure OOP in-memory repository backed by atomic JSON file persistence (`data/hisab-ledger.json`) and pre-seeded multi-month sample dataset demonstrating surplus (`উদ্বৃত্ত`) and deficit (`ঘাটতি`) carry-forward.
   - Maven Wrapper (`mvnw` / `mvnw.cmd`) targeting Java 21 bytecode (`maven.compiler.release=21`) compatible with installed JDK 26, Spring Boot 3.4+, JUnit 5 unit + MockMvc integration tests passing.
2. **Accurate Rollover & Multi-Period Reporting Engine:**
   - Month-by-month chronological rollover: `closingBalance = (previousCarryForward + totalMonthlyIncome) - totalMonthlyExpense`.
   - Surplus carries forward positively; deficit carries forward negatively and offsets next month's income.
   - Toggleable `"Include Previous Rollover"` (`includeRollover=true|false`) across reports.
   - Timeframes: **Monthly**, **6-Month (Half-Yearly — both calendar halves `H1/H2` and rolling last 6 months)**, and **Yearly**.
   - Granularity levels: **Overall Summary**, **Source-wise Breakdown**, and **Entry-wise Filterable Ledger + CSV export**.
3. **Glassmorphic Light Theme Frontend (`frontend/`):**
   - Vite + React + TypeScript + Tailwind CSS v4 adhering strictly to `DESIGN.md` (White + Light Green + Light Ash, zero purple/violet).
   - Interactive Dashboard, Sources & Entries Manager, Reports Center with step-by-step rollover math waterfall, and seamless API + `localStorage` offline/demo fallback when `VITE_API_BASE_URL` is unset or unreachable.
   - Vercel deployment ready (`frontend/vercel.json`, `.env.example`, zero TypeScript/build errors).
4. **Documentation & Repo Deliverables:**
   - Root `README.md` (OOP class diagram, design explanation, local run commands, Vercel deploy guide for `AbrarHamim345/Hisab`), root `.gitignore`, `frontend/vercel.json`.

---

## Tech Stack & Rationale

| Layer | Technology | Rationale |
| --- | --- | --- |
| Backend | Java 21 (compiled on JDK 26) + Spring Boot 3.4.x + Maven (`mvnw`) | Clear OOP modeling without ORM/JPA proxy distortion; `mvnw` runs cleanly even without system Maven. |
| Persistence | Thread-safe in-memory store + Jackson JSON snapshot (`data/hisab-ledger.json`) | Preserves true `Source -> List<Transaction>` OOP composition while persisting mutations across restarts. |
| Frontend | Vite + React 19 + TypeScript + Tailwind CSS v4 | Fast SPA suited for Vercel static hosting (`VITE_API_BASE_URL` env support). |
| Charts & Icons | Recharts + `@phosphor-icons/react` | Clean responsive charts and crisp single-family geometric icons. |
| Testing | JUnit 5 + Spring MockMvc (Backend), Vitest (Frontend logic/rollover parity) | Verifies rollover math, OOP invariants, REST endpoints, and frontend build/types. |

---

## File Structure

```text
Hisab/
├── DESIGN.md
├── README.md
├── .gitignore
├── backend/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── .mvn/wrapper/maven-wrapper.properties
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/hisab/
│       │   ├── HisabApplication.java
│       │   ├── config/ (CorsConfig, DataSeeder, StorageProperties)
│       │   ├── domain/ (Transaction, IncomeEntry, ExpenseEntry, Source, SourceKind, TransactionType, Reportable)
│       │   ├── dto/ (ApiDtos...)
│       │   ├── repository/ (LedgerRepository, JsonLedgerRepository)
│       │   ├── service/ (LedgerService, ReportService, CsvExportService)
│       │   └── controller/ (SourceController, TransactionController, ReportController, GlobalExceptionHandler)
│       ├── main/resources/application.properties
│       └── test/java/com/hisab/
│           ├── domain/DomainOopTest.java
│           ├── service/ReportServiceRolloverTest.java
│           └── controller/HisabApiIntegrationTest.java
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── vercel.json
    ├── .env.example
    ├── index.html
    └── src/
        ├── types/hisab.ts
        ├── lib/ (currency.ts, rollover.ts, api.ts, storage.ts, csv.ts, seed.ts)
        ├── hooks/useHisabLedger.ts
        ├── components/ (ui/, layout/, dashboard/, sources/, reports/)
        └── App.tsx
```

---

## Task Breakdown

| Task ID | Name | Agent | Skills | Priority | Dependencies | INPUT -> OUTPUT -> VERIFY |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Author `DESIGN.md` tokens & rationale | `project-planner` | `design-spec`, `frontend-design` | P0 | None | Spec -> `DESIGN.md` -> Valid YAML frontmatter + all canonical sections |
| T2 | Build Java OOP domain, repository, rollover/reporting engine & REST API | `backend-specialist` | `clean-code`, `api-patterns`, `architecture` | P0 | T1 | Spec -> `backend/` Java classes + `mvnw` -> `mvnw.cmd test` passes |
| T3 | Build Vite + React + Tailwind v4 Glassmorphic UI + offline/API sync | `frontend-specialist` | `frontend-design`, `frontend-architecture`, `tailwind-patterns`, `design-spec` | P1 | T1 | `DESIGN.md` + API contract -> `frontend/` -> `npm run build` + `tsc --noEmit` pass |
| T4 | Add Vitest rollover parity tests, JUnit edge-case tests & API checks | `test-engineer` | `testing-patterns`, `verify-changes` | P2 | T2, T3 | Backend + Frontend -> test suites -> all JUnit & Vitest tests pass |
| T5 | Create `README.md`, `.gitignore`, `frontend/vercel.json` & final audit | `devops-engineer` | `deployment-procedures`, `documentation-templates`, `lint-and-validate` | P2 | T2, T3, T4 | Monorepo -> deployment configs + docs -> build & security/lint verification |

---

## Phase X: Final Verification Checklist

- [x] Backend unit & MockMvc integration tests pass (`backend/mvnw.cmd test` — 11 passed)
- [x] Frontend TypeScript check passes (`tsc -b && npx tsc --noEmit`)
- [x] Frontend production build succeeds (`npm run build`)
- [x] Frontend unit tests pass (`npm test` — 5 passed)
- [x] `DESIGN.md` compliance (White / Light Green / Light Ash, zero purple, `BDT ৳`, `prefers-reduced-motion` & `prefers-reduced-transparency` fallbacks)
