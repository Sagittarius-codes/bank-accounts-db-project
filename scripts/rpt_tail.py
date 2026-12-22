"""Sections 8-9 and appendices."""
from pathlib import Path
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION, WD_ORIENT
from rpt_helpers import data_table, code_block, cap, para, bullet, numbered, page_break

ROOT = Path(__file__).resolve().parent.parent


def build_section_8(doc):
    doc.add_heading("8. Application Layer", level=1)
    para(doc,
         "The database is exposed through a small REST API and consumed by a single-page React dashboard. "
         "Both were kept deliberately thin: the API does no business logic beyond parameter validation and "
         "SQL, and the UI does no computation beyond summing what the API returns.")

    doc.add_heading("8.1 Backend (Node.js + Express + oracledb)", level=2)
    para(doc,
         "The backend consists of three files. `db.js` owns the connection pool and exposes a `query()` "
         "helper; `server.js` defines the routes; `.env` (created from `.env.example`) holds the FreeSQL "
         "credentials. `oracledb` runs in **Thin mode**, the default in version 6, which is a pure "
         "JavaScript implementation of the Oracle protocol \u2014 no Instant Client, no C compiler and no "
         "native build step are required.")
    code_block(doc, """// backend/db.js  (extract)
pool = await oracledb.createPool({
    user:        process.env.DB_USER.trim(),
    password:    process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT_STRING.trim(),   // tcps://host:1522/service
    poolMin: 1, poolMax: 4, poolIncrement: 1,
    poolTimeout: 60, queueTimeout: 15000,
});

// Every call uses bind variables - never string concatenation
const result = await connection.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });""")
    para(doc,
         "A shared `query()` helper lower-cases every column name before returning, so the JSON keys the "
         "React app consumes (`accountno`, `branchname`, `balance`) are stable regardless of Oracle\u2019s "
         "default upper-case identifiers. `autoCommit` is left `false` because the API is read-only; no "
         "route issues `INSERT`, `UPDATE` or `DELETE`.")

    para(doc, "**Endpoints**")
    data_table(
        doc,
        ["Method & path", "Purpose", "Bind variables", "Tables read"],
        [
            ["GET /api/health", "Confirms the pool can reach the database (`SELECT 1 FROM DUAL`).", "\u2014", "DUAL"],
            ["GET /api/accounts", "All accounts with branch, city, type, owners and subtype details. Optional `?city=` filter.", "`:city` (nullable)", "ACCOUNT, BRANCH, SAVINGS_ACCOUNT, CHECKING_ACCOUNT, ACCOUNT_OWNER, PERSON"],
            ["GET /api/branches", "Branches with manager name, account count and total balance.", "\u2014", "BRANCH, EMPLOYEE, PERSON, ACCOUNT"],
            ["GET /api/branches/:id/accounts", "One branch\u2019s profile plus its accounts; 404 if the branch does not exist.", "`:id`", "BRANCH, ACCOUNT, subtypes"],
            ["GET /api/customers", "Customers with phones, account count and a flag showing whether they are also employees.", "\u2014", "CUSTOMER, PERSON, EMPLOYEE, CUSTOMER_PHONE, ACCOUNT_OWNER"],
            ["GET /api/transactions", "Transaction log with account, city and resolved initiator name and role. Optional `?city=` filter.", "`:city` (nullable)", "TRANSACTION_LOG, ACCOUNT, BRANCH, TRANSACTION_INITIATOR, CUSTOMER, EMPLOYEE, PERSON"],
            ["GET /api/loans", "Loans with borrower and branch names.", "\u2014", "LOAN, BRANCH, PERSON"],
            ["GET /api/schema/tables", "Every table and view in the schema with its current row count.", "\u2014", "USER_TABLES, USER_VIEWS, each object"],
            ["GET /api/schema/tables/:name", "Column metadata (type, PK, nullability) plus one page of rows. The object name is checked against USER_TABLES/USER_VIEWS before it is quoted into the query.", "`:name`, `:off`, `:lim`", "USER_TAB_COLUMNS, USER_CONSTRAINTS, the selected object"],
            ["POST /api/sql/run", "Runs one statement from the SQL playground. Only SELECT, WITH, CREATE VIEW and DROP VIEW are accepted, and DML keywords are rejected.", "none (validated text)", "any readable object"],
        ],
        widths=[1.35, 2.15, 0.85, 2.15],
        size=7.4,
        caption="Table 8.1 \u2014 REST endpoints.",
    )
    para(doc,
         "The city filter is implemented with a single nullable bind variable rather than by building the "
         "SQL string, which keeps the statement plan stable and rules out SQL injection:")
    code_block(doc, """WHERE  (:city IS NULL OR UPPER(b.City) = UPPER(:city))""")

    para(doc, "**Error handling.** Every route wraps its query in `try/catch` and passes the error to a "
              "single helper that converts Oracle\u2019s `errorNum` into an `ORA-xxxxx` string and returns JSON "
              "instead of an HTML stack trace:")
    code_block(doc, """function handleOracleError(res, err, context) {
  const errorNum = err && typeof err.errorNum === 'number' ? err.errorNum : null;
  const oraCode  = errorNum !== null ? `ORA-${String(errorNum).padStart(5, '0')}` : null;
  const status   = (errorNum === 1017 || errorNum === 12170 || errorNum === 12541) ? 503 : 500;

  return res.status(status).json({
    error:   `Failed to ${context}`,
    oraCode,                       // e.g. "ORA-01017" on a wrong password
    message: err.message,
  });
}""")
    para(doc, "A typical failure therefore reaches the browser as clean, actionable JSON:")
    code_block(doc, """{
  "error": "Failed to fetch accounts",
  "oraCode": "ORA-01017",
  "message": "ORA-01017: invalid credential or not authorized; logon denied"
}""")
    para(doc,
         "A wrong `DB_USER` or `DB_PASSWORD` returns ORA-01017, an unreachable host or a blocked port returns "
         "ORA-12170 or ORA-12541 (HTTP 503), and a malformed `:id` is rejected with HTTP 400 before the "
         "database is contacted at all.")

    doc.add_heading("8.2 Frontend (React + Axios)", level=2)
    para(doc,
         "The dashboard is a responsive sidebar shell with **eight views** \u2014 Overview, Branches, Accounts, "
         "Transactions, Customers, Loans, Database and SQL Playground \u2014 plus a KPI strip that is always "
         "visible. Axios is configured once in `api.js` with a base URL of `/api`; Vite proxies `/api` to "
         "`http://localhost:5000` during development, so no CORS configuration is needed locally and the "
         "same code works behind a reverse proxy in production. Styling uses Tailwind CSS with shadcn-style "
         "primitives, variable fonts (Inter for text, Manrope for headings), staggered entrance animations "
         "and a light/dark theme, all of which respect `prefers-reduced-motion`.")
    data_table(
        doc,
        ["Feature", "Implementation"],
        [
            ["Total balance KPI", "Sums `balance` over the accounts returned for the current city filter."],
            ["Total accounts KPI", "Counts accounts and splits them into Savings vs Checking from `accounttype`."],
            ["Branches KPI", "Counts the branches in the current city scope."],
            ["Transactions KPI", "Counts the transactions returned for the current city."],
            ["City filter", "A `<select>` populated from the distinct cities in `/api/branches`; changing it re-queries `/api/accounts` and `/api/transactions` with `?city=`."],
            ["Branch inspector", "Clicking *Inspect Branch Accounts* calls `/api/branches/:id/accounts` and renders the branch\u2019s accounts in a nested dialog."],
            ["Customers tab", "Shows e-mail and phone list; customers who are also employees get an \u201cAlso Employee\u201d badge (overlapping specialisation made visible)."],
            ["Transactions tab", "Shows the resolved initiator name and role, which exercises the union type in the UI."],
            ["Database explorer", "Lists all 12 tables/views with row counts; selecting one shows its columns (PK and NOT NULL markers) and paginated rows via `/api/schema/tables/:name`."],
            ["SQL Playground", "Monospace editor with Ctrl+Enter, guarded execution through `/api/sql/run`, tabular results, Oracle error codes, and a library of **37 sample queries** in 8 categories (joins, aggregation, subqueries, set operators, CTEs, window functions, CASE, views)."],
            ["View lifecycle samples", "Create a view, query it, then drop it \u2014 all from the browser, demonstrating DDL as well as DML-free querying."],
            ["Error banner", "Displays the API\u2019s `error`, `oraCode` and `message` when a request fails."],
            ["Responsive layout", "CSS grid with `auto-fit`/`minmax` for KPI cards and branch cards; a collapsible sidebar and horizontally scrollable tables on narrow screens."],
        ],
        widths=[1.55, 4.95],
        size=8.2,
        caption="Table 8.2 \u2014 Dashboard features and how each is built.",
    )
    para(doc,
         "The visual language is deliberately restrained: a navy header, teal accents, white cards with a "
         "single border and one shadow level, and coloured badges for account and transaction types. All "
         "monetary values are formatted as `PKR` with two decimals and grouped thousands, so large balances "
         "remain readable.")

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(8)
    p.add_run().add_picture(str(ROOT / "report" / "_ui_preview" / "ui2-overview.png"), width=Inches(6.3))
    cap(doc, "Figure 8.1 \u2014 The upgraded Oracle dashboard: sidebar navigation, staggered KPI cards, gradient charts, "
             "custom fonts and a light/dark theme.")

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(ROOT / "report" / "_ui_preview" / "ui2-sql-result.png"), width=Inches(6.3))
    cap(doc, "Figure 8.2 \u2014 The SQL Playground: a sample query executed against Oracle, with the result grid and the "
             "sample library on the right.")

    doc.add_heading("8.3 Request Flow", level=2)
    code_block(doc, """Browser (React)                Express (Node.js)              Oracle Database
     |                              |                              |
     |-- GET /api/accounts?city= -->|                              |
     |                              |-- pool.getConnection() ----->|
     |                              |-- execute(SQL, {city}) ----->|  bind variable
     |                              |<-- rows (OUT_FORMAT_OBJECT)--|
     |                              |-- close() ------------------>|
     |<-- 200 application/json -----|                              |
     |  setAccounts(rows) -> render |                              |""")
    para(doc, "Because the pool is created once at start-up and reused, each request costs a round-trip "
              "rather than a new TLS handshake, which matters on a remote database behind a WAN.")

    doc.add_heading("8.4 Build and Run", level=2)
    code_block(doc, """# Backend
cd backend
npm install
copy .env.example .env        # then paste DB_USER, DB_PASSWORD, DB_CONNECT_STRING
npm start                     # -> http://localhost:5000/api/health

# Frontend (second terminal)
cd frontend
npm install
npm run dev                   # -> http://localhost:5173""")
    para(doc, "During development the API server logs the pool creation and the listening URL; the Vite "
              "server prints the local URL of the dashboard. Details of the build verification are in "
              "Table 1.2.")


def build_section_9(doc):
    doc.add_heading("9. Conclusion", level=1)
    para(doc,
         "The project delivers a complete, normalised banking database and a working three-tier "
         "application around it. Starting from a single unnormalised spreadsheet, the design was taken "
         "through 1NF, 2NF, 3NF and BCNF, and each step removed a named anomaly: repeating phone lists and "
         "transaction lists, a balance duplicated per owner, branch and manager data repeated per account, "
         "and subtype attributes that did not apply to every account.")
    para(doc,
         "The resulting twelve relations implement every EER construct in the brief. Overlapping "
         "specialisation is modelled with two independent subtype tables and demonstrated by Ahmed Khan, "
         "who is both customer 101 and employee 201. Disjoint specialisation is enforced beyond what a "
         "foreign key can express, using two triggers that reject any attempt to make an account both "
         "savings and checking. The union type is a real exclusive-OR in the schema rather than a "
         "convention in the application, and the M:N ownership relationship carries its own attribute, "
         "`OwnershipType`, which is what distinguishes primary from joint holders.")
    para(doc,
         "Referential actions were chosen per relationship instead of uniformly: cascades remove rows that "
         "cannot exist on their own (subtype rows, ownership rows, transactions of a closed account), "
         "`SET NULL` preserves entities that outlive the relationship (a branch without a manager), and "
         "restrict protects the ledger from losing a branch that still holds accounts. Deleting account "
         "1005 exercises the first group and leaves 30 persons, 13 accounts and 33 transactions \u2014 the state "
         "every query in Section 7 runs against.")
    para(doc,
         "The main lessons from the implementation were practical. Circular foreign keys between `BRANCH` "
         "and `EMPLOYEE` must be staged: create one table without the column, create the other, then "
         "`ALTER TABLE` and fill the links with `UPDATE`. A `CHECK` constraint can express exclusive-OR but "
         "cannot look into another table, so disjointness needs triggers. And naming every constraint makes "
         "failure messages usable, which is what allows the constraint tests to be read and verified at a "
         "glance.")
    para(doc,
         "Possible extensions include a stored procedure that performs a transfer atomically across two "
         "accounts, an audit trigger that records balance changes, and role-based authentication for the "
         "API. None of these is required by the brief, and none changes the schema that has been presented.")


def build_appendix_a(doc):
    """Landscape section holding the two EER diagrams at full width."""
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    sec.orientation = WD_ORIENT.LANDSCAPE
    new_w, new_h = sec.page_height, sec.page_width
    sec.page_width, sec.page_height = new_w, new_h
    sec.left_margin = sec.right_margin = Inches(0.55)
    sec.top_margin = sec.bottom_margin = Inches(0.5)

    doc.add_heading("Appendix A \u2014 EER Diagrams", level=1)
    para(doc,
         "Both diagrams are also stored as Mermaid source (`diagrams/eer_person_side.mmd` and "
         "`diagrams/eer_account_side.mmd`) so they can be re-rendered or pasted into any Mermaid-aware "
         "editor. Notation: PK = primary key, FK = foreign key, UK = unique key, (o) overlapping, "
         "(d) disjoint, (U) union type; crow\u2019s-foot style cardinalities are written next to each line.",
         size=9.5)
    img1 = ROOT / "diagrams" / "eer_person_side.png"
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(img1), width=Inches(9.7))
    cap(doc, "Figure A.1 \u2014 Person side: overlapping specialisation, union type, 1:1 manages, 1:M employs, "
             "multivalued attribute, composite address and loans.")

    # Second diagram on its own landscape page
    img2 = ROOT / "diagrams" / "eer_account_side.png"
    p = doc.add_paragraph()
    p.paragraph_format.page_break_before = True
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(img2), width=Inches(9.7))
    cap(doc, "Figure A.2 \u2014 Account side: disjoint specialisation enforced by triggers, M:N ownership "
             "through ACCOUNT_OWNER, branch\u2013account and account\u2013transaction 1:M relationships.")

    # Back to portrait for the remaining appendices
    sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
    sec2.orientation = WD_ORIENT.PORTRAIT
    sec2.page_width, sec2.page_height = Inches(8.5), Inches(11)
    sec2.left_margin = sec2.right_margin = Inches(1.0)
    sec2.top_margin = Inches(0.9)
    sec2.bottom_margin = Inches(0.9)


def build_appendix_b(doc):
    doc.add_heading("Appendix B \u2014 How to Run Everything", level=1)
    para(doc, "This appendix is the short version of Sections 2 and 8 for someone who just wants the "
              "project running.")

    doc.add_heading("B.1 Oracle FreeSQL", level=2)
    for idx, s in enumerate([
        "Sign in at **freesql.com** and open **SQL Worksheet** on your own schema connection.",
        "Open **Connect to the Database**, click **Generate Password** and copy the password; copy the **TCPS connect string** as well.",
        "In the worksheet, open `sql/schema.sql`, press **Run Script**, and wait for the verification queries at the end to list 12 tables, 3 sequences and 2 triggers.",
        "Open `sql/data.sql`, press **Run Script**, and confirm the row-count result matches Table 6.4 (PERSON 30, ACCOUNT 13, TRANSACTION_LOG 33, and so on).",
        "Open `sql/queries.sql`, press **Run Script**, and check that six result grids appear, none of them empty.",
        "Open `sql/constraint_tests.sql` and run each statement individually with **Run Statement**; four ORA-02290 errors are the expected outcome.",
    ], 1):
        numbered(doc, s, idx)
    para(doc, "**Re-running from scratch:** simply run `sql/schema.sql` again. Its opening block drops only "
              "this project\u2019s twelve tables, three sequences and two triggers, then recreates them; follow "
              "it with `data.sql`. No other object in the schema is touched.")

    doc.add_heading("B.1.1 Local Oracle alternative", level=3)
    para(doc, "If FreeSQL is unavailable, the identical scripts run on a local **Oracle Database 23ai Free** "
              "installation (Windows). The project schema used for the verification run was `BANKLAB` in the "
              "`FREEPDB1` pluggable database, and the scripts were executed with the bundled runner:")
    code_block(doc, """cd backend
node scripts/run-sql.js ../sql/schema.sql
node scripts/run-sql.js ../sql/data.sql
node scripts/run-sql.js ../sql/queries.sql
node scripts/run-sql.js ../sql/constraint_tests.sql --expect-errors""")
    para(doc, "In **SQL Developer** create a connection with host `localhost`, port `1521`, service name "
              "`FREEPDB1`, user `BANKLAB` and the schema password, then open the same files in a worksheet. "
              "The scripts do not depend on FreeSQL-specific features \u2014 only on a normal Oracle schema.")

    doc.add_heading("B.2 Backend", level=2)
    code_block(doc, """cd backend
npm install
copy .env.example .env
# edit .env:
#   DB_USER=<your FreeSQL schema user>
#   DB_PASSWORD=<generated schema password>
#   DB_CONNECT_STRING=tcps://<host>:<port>/<service>
#   PORT=5000
#   CORS_ORIGIN=http://localhost:5173
npm start""")
    para(doc, "Check `http://localhost:5000/api/health` first: `{\"status\":\"ok\",\"database\":\"connected\"}` "
              "means the pool and the credentials are correct. Then try `http://localhost:5000/api/branches` "
              "and `http://localhost:5000/api/accounts?city=Islamabad`.")

    doc.add_heading("B.3 Frontend", level=2)
    code_block(doc, """cd frontend
npm install
npm run dev          # http://localhost:5173
npm run build        # production bundle in frontend/dist""")
    para(doc, "The Vite dev server proxies `/api` to `http://localhost:5000`, so the dashboard and API can "
              "be started independently. If the API runs on another host, set `VITE_API_BASE_URL` in "
              "`frontend/.env` instead of relying on the proxy.")

    doc.add_heading("B.4 Troubleshooting", level=2)
    data_table(
        doc,
        ["Symptom", "Likely cause", "Fix"],
        [
            ["ORA-01017 in API logs or error banner", "Wrong user or password, or the password was regenerated.", "Regenerate the schema password in FreeSQL and update `backend/.env`."],
            ["ORA-12170 / ORA-12541 (HTTP 503)", "Connect string typo, blocked network, or the `tcps://` prefix was dropped.", "Paste the connect string exactly as shown in \u201cConnect to the Database\u201d."],
            ["ORA-00955 / ORA-00942 on first run", "An object from an earlier attempt already exists, or the worksheet is pointed at the wrong connection.", "Re-run `schema.sql` from the top; confirm the connection selector shows your schema."],
            ["ORA-00001 on data.sql", "`data.sql` was run twice without re-running `schema.sql`.", "Run `schema.sql` then `data.sql` again."],
            ["Dashboard shows a red \u201cConnection Error\u201d banner", "Backend not started, or CORS origin mismatch.", "Start the backend on port 5000; check `CORS_ORIGIN` matches the Vite URL."],
            ["Constraint test does not show an error", "The whole file was run at once and stopped on the first failing statement, or the rows were already inserted.", "Run each test statement individually; re-run `schema.sql` + `data.sql` to reset."],
        ],
        widths=[1.65, 2.2, 2.65],
        size=8.0,
        caption="Table B.1 \u2014 Common problems and remedies.",
    )

    doc.add_heading("B.5 Project File Inventory", level=2)
    data_table(
        doc,
        ["Path", "Contents"],
        [
            ["sql/schema.sql", "Cleanup block, sequences, 12 tables, constraints, ALTER TABLE steps, 2 triggers, verification queries"],
            ["sql/data.sql", "Seed inserts, UPDATE statements, the two DELETE demonstrations, COMMIT and row-count verification"],
            ["sql/queries.sql", "Queries A\u2013F"],
            ["sql/constraint_tests.sql", "Four failing CHECK tests plus two commented bonus tests"],
            ["backend/server.js", "Express routes and the Oracle error helper"],
            ["backend/db.js", "Thin-mode connection pool and the `query()` helper"],
            ["backend/.env.example", "Template for `DB_USER`, `DB_PASSWORD`, `DB_CONNECT_STRING`, `PORT`, `CORS_ORIGIN`"],
            ["frontend/src/App.jsx", "Dashboard component (KPIs, tabs, city filter, branch inspector)"],
            ["frontend/src/api.js", "Axios instance and the endpoint wrappers"],
            ["frontend/src/index.css", "Responsive styling"],
            ["diagrams/eer_person_side.mmd, .png", "Person-side EER diagram (Mermaid source and rendered image)"],
            ["diagrams/eer_account_side.mmd, .png", "Account-side EER diagram (Mermaid source and rendered image)"],
            ["scripts/validate_sqlite.py", "Local logic verification of keys, cascades, queries and constraint failures"],
            ["scripts/generate_diagrams.py, build_report.py", "Generators for the diagrams and for this report"],
            ["report/Project_Report.docx", "This document"],
            ["README.md", "Quick-start guide and project overview"],
        ],
        widths=[2.35, 4.15],
        size=8.0,
        caption="Table B.2 \u2014 Where each deliverable lives.",
    )
