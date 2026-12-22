# Bank Accounts and Transactions Management System

COMSATS University Islamabad

Two complete implementations of the same banking domain, served from one React UI:

| Edition | Database | What it demonstrates |
|---|---|---|
| **Oracle edition** | Oracle Database 23ai Free (local) or Oracle FreeSQL | 12 normalised relations (BCNF), EER constructs, triggers, constraint tests, six analytical queries |
| **MongoDB edition** | MongoDB (local) | 11 document collections with JSON Schema validators, role-based banking app (admin / manager / teller / customer), 23 demo logins, 566 seeded transactions |

The header of the UI has a **data-source switch**: `Oracle FreeSQL` opens the read-only analytics console, `MongoDB` opens the authenticated banking application.

---

## 1. Project Structure

```
bank-accounts-db-project/
├── sql/                         Oracle edition
│   ├── schema.sql               Re-runnable cleanup + sequences + 12 tables + constraints + triggers
│   ├── data.sql                 30 persons / 14 accounts / 35 transactions, UPDATEs, DELETEs, COMMIT
│   ├── queries.sql              Queries A–F (JOIN, GROUP BY, subquery, INTERSECT, MINUS, UNION)
│   ├── sample_queries.sql       37 playground examples (joins, subqueries, windows, views…)
│   └── constraint_tests.sql     4 failing CHECK tests (ORA-02290) + 2 bonus tests
├── backend/
│   ├── app.js                   Express app (Oracle + MongoDB routes)
│   ├── server.js                Startup: Oracle pool (optional) + MongoDB (local)
│   ├── db.js                    Oracle Thin-mode pool
│   ├── mongo/
│   │   ├── setup.js             11 collections, $jsonSchema validators, indexes
│   │   ├── seedData.js          Deterministic data generator
│   │   ├── seed.js              Seeds the DB and writes CREDENTIALS.md
│   │   ├── services.js          Transfers, deposits, loans, audit, notifications
│   │   ├── auth.js              bcrypt + JWT cookie + role middleware
│   │   └── routes/              auth, customer, manager, teller, admin
│   ├── tests/mongo.test.js      11 integration tests
│   └── .env.example
├── frontend/
│   └── src/
│       ├── App.jsx              Oracle console shell (8 views)
│       ├── views/               Overview, Branches, Accounts, Transactions, Customers, Loans,
│       │                        Database explorer, SQL Playground
│       ├── oracle/sampleQueries.js  37 SQL samples used by the playground
│       ├── mongo/               MongoDB banking app (login + role workspaces)
│       └── components/ui/       shadcn-style primitives (Tailwind)
├── diagrams/                    Chen-notation EER diagram (Mermaid approximation + PNG)
├── report/Project_Report.docx   50-page report (Oracle design + MongoDB appendix)
├── CREDENTIALS.md               All MongoDB demo logins, passwords, roles and account types
├── README.md
└── scripts/                     Validation, diagram and report generators
```

---

## 2. Quick Start

### 2.1 MongoDB edition (no external credentials needed)

```powershell
cd backend
npm install
# .env is already configured for local MongoDB; see .env.example for the template
npm run seed        # creates pakbank, validators, indexes, demo data and CREDENTIALS.md
npm start           # API on http://localhost:5000
```

```powershell
cd frontend
npm install
npm run dev         # http://localhost:5173 → click "MongoDB" in the header
```

Log in with any account from `CREDENTIALS.md`. The shared demo passwords are:

| Role | Password | Example login |
|---|---|---|
| Administrator | `Admin@2026` | `admin@pakbank.local` |
| Branch manager | `Manager@2026` | `manager.isb@pakbank.local` |
| Teller | `Teller@2026` | `teller.isb@pakbank.local` |
| Customer | `Customer@2026` | `fatima.zahra@pakbankmail.pk` |

Run the API tests with `cd backend; npm test` (uses a separate `pakbank_test` database).

### 2.2 Oracle edition

**Option A \u2014 Oracle FreeSQL (course environment):** sign in at freesql.com, open **SQL Worksheet** on your schema, generate the schema password and copy the TCPS connect string, put `DB_USER`, `DB_PASSWORD`, `DB_CONNECT_STRING` into `backend/.env`, then run `sql/schema.sql` → `sql/data.sql` → `sql/queries.sql` → `sql/constraint_tests.sql` (one statement at a time).

**Option B \u2014 local Oracle Database 23ai Free + SQL Developer (what was actually run):**
- Database: Oracle Database 23ai Free on Windows, home `D:\Installed\dbhomeFree`, listener on `localhost:1521`, PDB service `FREEPDB1`.
- SQL Developer connection: host `localhost`, port `1521`, service name `FREEPDB1`, user `banklab`, password `BankLab_2026!` (demo schema created for this project).
- Run a script from the command line with the included runner:
  ```powershell
  cd backend
  node scripts/run-sql.js ../sql/schema.sql
  node scripts/run-sql.js ../sql/data.sql
  node scripts/run-sql.js ../sql/queries.sql
  node scripts/run-sql.js ../sql/constraint_tests.sql --expect-errors
  ```
- `schema.sql` starts with a safe cleanup that drops only this project's objects, so it can be re-run at any time. No `CREATE DATABASE`, `CREATE USER`, tablespace or DBA commands are used by the project scripts, and there are no SQL*Plus-only commands.

---

## 3. Oracle Edition at a Glance

| # | Table | Key idea |
|---|-------|----------|
| 1 | `PERSON` | Supertype shared by customers and employees |
| 2 | `CUSTOMER` | Subtype, `PersonID UNIQUE`, `Email UNIQUE` (overlapping with Employee) |
| 3 | `CUSTOMER_PHONE` | Multivalued attribute, PK `(CustomerID, PhoneNumber)` |
| 4 | `EMPLOYEE` | Subtype, `BranchID` added by `ALTER TABLE` |
| 5 | `BRANCH` | Composite address, `ManagerID UNIQUE` (1:1) |
| 6 | `ACCOUNT` | `BranchID NOT NULL`, `Balance >= 0` |
| 7 | `SAVINGS_ACCOUNT` | Disjoint subtype, `InterestRate >= 0` |
| 8 | `CHECKING_ACCOUNT` | Disjoint subtype, `OverdraftLimit >= 0` |
| 9 | `ACCOUNT_OWNER` | M:N associative table, `OwnershipType` |
| 10 | `TRANSACTION_INITIATOR` | Union type: Customer **XOR** Employee |
| 11 | `TRANSACTION_LOG` | `Amount > 0`, `TransType` CHECK, `InitiatorID` via ALTER TABLE |
| 12 | `LOAN` | Branch + borrower |

Sequences: `seq_person` (1), `seq_account` (1000), `seq_trans` (5000), all `NOCACHE`.
Final counts after deletes: PERSON 30, CUSTOMER 16, CUSTOMER_PHONE 17, EMPLOYEE 8, BRANCH 3,
ACCOUNT 13, SAVINGS_ACCOUNT 7, CHECKING_ACCOUNT 6, ACCOUNT_OWNER 17,
TRANSACTION_INITIATOR 5, TRANSACTION_LOG 33, LOAN 8.

The 50-page report covers UNF → 1NF → 2NF → 3NF → BCNF, all FDs and candidate keys, the EER mapping, DDL/DML, the six queries with expected output, and the MongoDB edition in Appendix C.

**Oracle console features (8 views):** Overview (KPIs + charts), Branches (drill-down), Accounts (detail dialog), Transactions, Customers, Loans, **Database explorer** (every table/view with columns, PK markers and paginated rows) and **SQL Playground** (guarded SELECT / WITH / CREATE VIEW / DROP VIEW execution with 37 sample queries across 8 categories). The UI uses Tailwind + shadcn-style components, Inter/Manrope variable fonts, entrance animations, a light/dark theme and a responsive sidebar.

---

## 4. MongoDB Edition at a Glance

**Collections:** `people`, `branches`, `employees`, `customers`, `accounts`, `transactions`,
`loans`, `users`, `beneficiaries`, `notifications`, `auditLogs` (+ `counters` for business keys).

**Seeded volume:** 36 people · 6 branches · 12 employees · 20 customers · 48 accounts ·
566 transactions · 16 loans · 23 users · 20 beneficiaries · 23 notifications · 30 audit logs.

**Roles and views (26 views total):**

| Workspace | Views |
|---|---|
| Login | Split-screen sign-in with demo quick-fill |
| Customer | Dashboard, accounts, account detail + CSV statement, transfer, loans (apply/repay), beneficiaries, notifications, profile |
| Branch manager | Branch overview with charts, accounts (freeze), customers, transactions, loan approvals (approve/reject/disburse), staff |
| Administrator | Global overview, branches, employees, customers, accounts, loans, users & roles, audit logs |
| Teller | Counter overview, deposit/withdraw/transfer, open account |

**Integrity without foreign keys:** JSON Schema validators (`$jsonSchema`) on every collection,
an `$expr` rule enforcing savings/checking disjointness, unique and partial-unique indexes,
and guarded atomic `$inc` updates for every balance change.

**Security:** bcrypt password hashes, JWT in an httpOnly cookie, role and branch scoping on the
server (not just hidden in the UI), and an audit log for sensitive actions.

---

## 5. Verification Status

| Item | Status |
|---|---|
| Oracle SQL scripts | **Executed on Oracle Database 23ai Free (local)**: `schema.sql` 25 statements OK, `data.sql` 190 statements OK with the documented row counts, `queries.sql` returned 6/3/7/3/3/24 rows, `constraint_tests.sql` produced the 4 expected `ORA-02290` failures. The FreeSQL browser worksheet itself was not available. |
| Oracle data/query logic | Also **verified independently** with `scripts/validate_sqlite.py`, which replays the same SQL files against an equivalent SQLite schema. |
| MongoDB API | **11/11 integration tests pass** (`backend: npm test`) covering auth, role scoping, transfers, insufficient funds, teller branch limits, loan approval/disbursement, admin role changes, validators and seed invariants. |
| Frontend | `npm run build` succeeds; all four role workspaces, the login flow and the Oracle↔MongoDB source switch were exercised in a real browser with Playwright. |
| Report | Generated and rendered to PDF for layout review (50 pages). |

---

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `Oracle source unavailable` in API logs | Expected without FreeSQL credentials. The MongoDB edition still runs. Add `DB_*` to `backend/.env`. |
| `MongoDB source unavailable` | Start the MongoDB service (`Get-Service MongoDB`) or fix `MONGODB_URI`. |
| `ORA-01017` | Regenerate the schema password in FreeSQL and update `.env`. |
| `ORA-12170` / `ORA-12541` | Re-paste the connect string with the `tcps://` prefix. |
| `ORA-00001` in `data.sql` | Run `schema.sql` then `data.sql` again (data was not reset). |
| Login fails in the MongoDB app | Re-run `npm run seed` in `backend` and use a login from `CREDENTIALS.md`. |
| Dashboard shows a connection error | Start the backend on port 5000; check `CORS_ORIGIN` matches the Vite URL. |
| Constraint test shows no error | Run each statement individually; the worksheet stops at the first error. |
