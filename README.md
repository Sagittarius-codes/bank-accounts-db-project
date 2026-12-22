# Bank Accounts and Transactions Management System

**Database Systems Lab — Mid Term Project**
COMSATS University Islamabad · Section BCS-3B · Submitted to Dr. Rubina Adnan

A BCNF-normalised Oracle database (12 tables, 3 sequences, triggers) hosted on
**Oracle FreeSQL**, exposed through a **Node.js + Express** REST API using
`oracledb` in Thin mode and visualised in a **React + Axios** dashboard.

---

## 1. Project Structure

```
bank-accounts-db-project/
├── sql/
│   ├── schema.sql              # Re-runnable cleanup + sequences + 12 tables + constraints + triggers
│   ├── data.sql                # Seed data, UPDATEs, DELETE + cascade demo, COMMIT
│   ├── queries.sql             # Queries A–F (JOIN, GROUP BY, subquery, INTERSECT, MINUS, UNION)
│   └── constraint_tests.sql    # 4 failing CHECK tests (ORA-02290) + 2 bonus tests
├── backend/
│   ├── server.js               # Express routes + Oracle error → JSON helper
│   ├── db.js                   # Thin-mode connection pool + query() helper
│   ├── package.json
│   └── .env.example            # DB_USER, DB_PASSWORD, DB_CONNECT_STRING, PORT, CORS_ORIGIN
├── frontend/
│   ├── src/App.jsx             # Dashboard (KPIs, tabs, city filter, branch inspector)
│   ├── src/api.js              # Axios instance + endpoint wrappers
│   ├── src/index.css           # Responsive styling
│   ├── index.html
│   ├── vite.config.js          # Dev proxy /api → http://localhost:5000
│   └── package.json
├── diagrams/
│   ├── eer_person_side.mmd / .png    # Person, roles, branch, union initiator, loan
│   └── eer_account_side.mmd / .png   # Accounts, disjoint subtypes, ownership, transactions
├── report/
│   └── Project_Report.docx     # Full report (cover, TOC, normalisation, queries, appendices)
├── scripts/
│   ├── validate_sqlite.py      # Local logic verification (not Oracle)
│   ├── generate_diagrams.py    # Renders the EER diagrams
│   ├── build_report.py         # Generates the .docx
│   └── ...                     # Report section modules + helpers
└── README.md
```

---

## 2. Database Design at a Glance

| # | Table | Key idea |
|---|-------|----------|
| 1 | `PERSON` | Supertype shared by customers and employees |
| 2 | `CUSTOMER` | Subtype, `PersonID UNIQUE`, `Email UNIQUE` — overlapping with Employee |
| 3 | `CUSTOMER_PHONE` | Multivalued attribute, PK `(CustomerID, PhoneNumber)` |
| 4 | `EMPLOYEE` | Subtype, `BranchID` added by `ALTER TABLE` |
| 5 | `BRANCH` | Composite address (`Street`, `City`), `ManagerID UNIQUE` (1:1) |
| 6 | `ACCOUNT` | `BranchID NOT NULL`, `Balance >= 0` |
| 7 | `SAVINGS_ACCOUNT` | Disjoint subtype, `InterestRate >= 0` |
| 8 | `CHECKING_ACCOUNT` | Disjoint subtype, `OverdraftLimit >= 0` |
| 9 | `ACCOUNT_OWNER` | M:N associative table, `OwnershipType IN ('Primary','Joint')` |
| 10 | `TRANSACTION_INITIATOR` | Union type: Customer **XOR** Employee |
| 11 | `TRANSACTION_LOG` | `Amount > 0`, `TransType IN (...)`, `InitiatorID` added by `ALTER TABLE` |
| 12 | `LOAN` | Branch + borrower, `Amount > 0` |

Sequences: `seq_person` (1), `seq_account` (1000), `seq_trans` (5000) — all `NOCACHE`.

**EER concepts implemented:** overlapping specialisation (PERSON → CUSTOMER / EMPLOYEE),
disjoint specialisation with triggers (ACCOUNT → SAVINGS / CHECKING), union type
(TRANSACTION_INITIATOR with exclusive-OR CHECK), 1:1 (Employee manages Branch),
1:M (Branch employs Employees, Branch holds Accounts), M:N (Account ↔ Person via
ACCOUNT_OWNER), multivalued attribute (CUSTOMER_PHONE), composite attribute
(Branch address = Street + City).

**After all deletes:** PERSON 30, CUSTOMER 16, CUSTOMER_PHONE 17, EMPLOYEE 8, BRANCH 3,
ACCOUNT 13, SAVINGS_ACCOUNT 7, CHECKING_ACCOUNT 6, ACCOUNT_OWNER 17,
TRANSACTION_INITIATOR 5, TRANSACTION_LOG 33, LOAN 8.

---

## 3. Step-by-Step: Oracle FreeSQL (Beginner)

FreeSQL gives you **your own schema** inside a hosted Oracle Database. Everything is done
in the browser — nothing to install. You never need `CREATE DATABASE`, `CREATE USER`,
tablespaces or DBA privileges.

### 3.1 Create an account and open the worksheet
1. Go to **https://freesql.com**, sign up (or sign in) and open the workspace.
2. Click **SQL Worksheet** (may appear as *Launch Worksheet* / *Open SQL*).
3. Confirm the connection selector at the top shows **your own schema**.

### 3.2 Get your connection details
Open **Connect to the Database** (or *Connection Details*):
- **DB_USER** — the schema/user name shown at the top of the worksheet.
- **DB_PASSWORD** — click **Generate Password** (or *Reset Schema Password*) and copy it immediately.
- **DB_CONNECT_STRING** — copy the **TCPS connect string** exactly, e.g.
  `tcps://<host>:1522/<service_name>`.

### 3.3 Run the scripts in order (browser worksheet)
For each file: open it, paste into the worksheet, press **Run Script**.

| # | File | What to expect |
|---|------|----------------|
| 1 | `sql/schema.sql` | Cleanup runs, then sequences, tables, constraints, `ALTER TABLE`s and triggers are created; the trailing queries list **12 tables, 3 sequences, 2 triggers**. |
| 2 | `sql/data.sql` | Inserts, UPDATEs, 2 DELETEs and `COMMIT`; the final query returns the row counts listed above. |
| 3 | `sql/queries.sql` | Six result grids — **each has at least one row**. |
| 4 | `sql/constraint_tests.sql` | Run **one statement at a time** with **Run Statement**: Tests 1–4 must fail with **ORA-02290** (Bonus 5 → ORA-20001, Bonus 6 → ORA-02290). |

> `schema.sql` starts with a safe, re-runnable cleanup that drops **only this project's**
> objects (12 tables, 3 sequences, 2 triggers). To reset, just run `schema.sql` again and
> then `data.sql`.

### 3.4 Quick verification
```sql
-- 12
SELECT COUNT(*) FROM user_tables
WHERE table_name IN ('PERSON','CUSTOMER','CUSTOMER_PHONE','EMPLOYEE','BRANCH',
                     'ACCOUNT','SAVINGS_ACCOUNT','CHECKING_ACCOUNT','ACCOUNT_OWNER',
                     'TRANSACTION_INITIATOR','TRANSACTION_LOG','LOAN');
-- 2
SELECT trigger_name, status FROM user_triggers
WHERE trigger_name IN ('TRG_SAVINGS_DISJOINT','TRG_CHECKING_DISJOINT');
-- 5 / 8 / 13
SELECT (SELECT COUNT(*) FROM ACCOUNT) AS accounts,
       (SELECT COUNT(*) FROM TRANSACTION_LOG) AS txns,
       (SELECT COUNT(*) FROM PERSON) AS persons
FROM dual;
```
No SQL*Plus-only commands are used anywhere (`SET`, `PROMPT`, `SPOOL`, etc. are absent).

---

## 4. Run the Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
# edit .env with your FreeSQL values:
#   DB_USER=...
#   DB_PASSWORD=...
#   DB_CONNECT_STRING=tcps://<host>:1522/<service>
#   PORT=5000
#   CORS_ORIGIN=http://localhost:5173
npm start
```

`oracledb` runs in **Thin mode** (pure JavaScript, no Instant Client needed) and understands
`tcps://` directly.

### API endpoints

| Method & path | Description |
|---|---|
| `GET /api/health` | `SELECT 1 FROM DUAL` — checks pool + credentials |
| `GET /api/accounts` | Accounts with branch, city, type, owners; optional `?city=` |
| `GET /api/branches` | Branches with manager name, account count, total balance |
| `GET /api/branches/:id/accounts` | One branch + its accounts (404 if unknown) |
| `GET /api/customers` | Customers with phones, account count, "also employee" flag |
| `GET /api/transactions` | Transactions with initiator name/role; optional `?city=` |
| `GET /api/loans` | Loans with borrower and branch |

All queries use bind variables (`:city`, `:id`). Oracle errors are returned as JSON:
```json
{ "error": "Failed to fetch accounts", "oraCode": "ORA-01017", "message": "ORA-01017: ..." }
```
Test it: `http://localhost:5000/api/health`, then `http://localhost:5000/api/branches`.

---

## 5. Run the Frontend

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle in frontend/dist
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so start the backend first.
Features: total balance, total accounts, branches and transactions KPIs; city filter
(All / Islamabad / Lahore / Karachi); tabs for Overview, Branches, Accounts, Transactions,
Customers and Loans; branch inspector; error banner showing ORA codes.

---

## 6. Report

`report/Project_Report.docx` contains:
cover page (COMSATS University Islamabad, title, Section BCS-3B, Submitted To:
Dr. Rubina Adnan, empty 4-row member table), table of contents, project overview and
three-tier architecture, FreeSQL walkthrough, EER concepts with data examples, relational
schema, normalisation UNF → 1NF → 2NF → 3NF → BCNF with FDs/candidate keys/assumptions,
DDL/DML/constraint-test tables, Queries A–F with SQL and expected output, application
summary, conclusion, Appendix A (EER diagrams) and Appendix B (how to run).

Fill in the four member names and registration numbers on the cover before submitting.

---

## 7. Verification Status — what was actually run

| Item | Status |
|---|---|
| `sql/*.sql` on a live Oracle FreeSQL schema | **Not executed here** — no FreeSQL credentials in the build environment. Scripts were written and reviewed for Oracle syntax. |
| Key order, cascade result, row counts, Queries A–F, constraint failures | **Verified locally** with an equivalent SQLite replay (`scripts/validate_sqlite.py`): it parses and replays the real `data.sql`, `queries.sql` and `constraint_tests.sql`. All row counts matched, all 6 queries returned rows (6, 3, 7, 3, 3, 24), all 4 constraint tests were rejected. This validates logic, **not** Oracle execution. |
| Backend | `npm install` ✔ (oracledb 6.10.0, Thin mode confirmed) · `node --check` ✔ · not started against a live FreeSQL schema. |
| Frontend | `npm install` ✔ · `npm run build` ✔ (Vite production build succeeded). |
| Report & diagrams | Generated programmatically; report rendered to PDF for layout checks. |

Expected query outputs in the report were computed from the same local replay and will match
the Oracle run once the scripts are executed on FreeSQL.

---

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `ORA-01017` | Regenerate the schema password in FreeSQL and update `backend/.env`. |
| `ORA-12170` / `ORA-12541` | Re-paste the connect string with the `tcps://` prefix. |
| `ORA-00955` / `ORA-00942` | Re-run `schema.sql` from the top; confirm the worksheet uses your schema. |
| `ORA-00001` in `data.sql` | Run `schema.sql` then `data.sql` again (data was not reset). |
| Red "Connection Error" in the dashboard | Start the backend on port 5000; check `CORS_ORIGIN`. |
| Constraint test shows no error | Run each statement individually; the worksheet stops at the first error. |
