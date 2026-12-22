"""Report front matter and Sections 1-4."""
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from rpt_helpers import (data_table, code_block, cap, para, bullet, numbered,
                         page_break, add_toc, add_runs, NAVY, MUTED, TEXT, TEAL)


def build_cover(doc):
    # Top spacing
    for _ in range(2):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("COMSATS UNIVERSITY ISLAMABAD")
    r.bold = True
    r.font.size = Pt(26)
    r.font.color.rgb = NAVY
    r.font.name = "Calibri"

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run("Department of Computer Science")
    r.font.size = Pt(13)
    r.font.color.rgb = MUTED
    r.italic = True

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(18)
    r = p.add_run("CSC-3xx  \u2022  Database Systems Lab")
    r.font.size = Pt(11)
    r.font.color.rgb = MUTED

    # Divider
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(20)
    r = p.add_run("\u2500" * 46)
    r.font.color.rgb = TEAL
    r.font.size = Pt(9)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run("DATABASE SYSTEMS LAB")
    r.bold = True
    r.font.size = Pt(15)
    r.font.color.rgb = TEAL

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(26)
    r = p.add_run("MID TERM PROJECT REPORT")
    r.bold = True
    r.font.size = Pt(20)
    r.font.color.rgb = NAVY

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run("Bank Accounts and Transactions")
    r.bold = True
    r.font.size = Pt(24)
    r.font.color.rgb = NAVY

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(14)
    r = p.add_run("Management System")
    r.bold = True
    r.font.size = Pt(24)
    r.font.color.rgb = NAVY

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(26)
    r = p.add_run(
        "A BCNF-normalised Oracle database hosted on Oracle FreeSQL, exposed through a\n"
        "Node.js / Express REST API and visualised in a React dashboard \u2014 with a MongoDB edition\n"
        "and role-based banking views in the same UI"
    )
    r.italic = True
    r.font.size = Pt(10.5)
    r.font.color.rgb = MUTED

    # Course / submission table
    t = doc.add_table(rows=4, cols=2)
    t.alignment = 1
    from rpt_helpers import set_table_borders, set_cell_margins, cell_text
    set_table_borders(t, color="D6DEE8", size=4)
    set_cell_margins(t, top=70, bottom=70, left=110, right=110)
    rows = [
        ("Course Title", "Database Systems Lab"),
        ("Project Title", "Bank Accounts and Transactions Management System"),
        ("Section", "BCS-3B"),
        ("Submitted To", "Dr. Rubina Adnan"),
    ]
    for i, (k, v) in enumerate(rows):
        c0, c1 = t.rows[i].cells
        c0.width = Inches(1.75)
        c1.width = Inches(4.45)
        cell_text(c0, k, bold=True, size=10, color=NAVY)
        cell_text(c1, v, size=10)

    doc.add_paragraph().paragraph_format.space_after = Pt(10)

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run("Submitted By")
    r.bold = True
    r.font.size = Pt(11)
    r.font.color.rgb = NAVY

    mt = doc.add_table(rows=1, cols=3)
    from rpt_helpers import set_table_borders as stb, set_cell_margins as scm, cell_text as ct, shade_cell
    stb(mt, color="D6DEE8", size=4)
    scm(mt, top=70, bottom=70, left=110, right=110)
    heads = ["#", "Name", "Registration Number"]
    for i, h in enumerate(heads):
        shade_cell(mt.rows[0].cells[i], "0F2744")
        ct(mt.rows[0].cells[i], h, bold=True, size=9.5, color=RGBColor(0xFF, 0xFF, 0xFF))
    for n in range(1, 5):
        cells = mt.add_row().cells
        ct(cells[0], str(n), size=9.5)
        ct(cells[1], "", size=9.5)
        ct(cells[2], "", size=9.5)
    for row in mt.rows:
        row.cells[0].width = Inches(0.45)
        row.cells[1].width = Inches(2.85)
        row.cells[2].width = Inches(2.9)

    doc.add_paragraph().paragraph_format.space_after = Pt(8)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Semester Project  \u2022  Fall 2026")
    r.font.size = Pt(9.5)
    r.font.color.rgb = MUTED


def build_toc(doc):
    p = doc.add_paragraph()
    p.paragraph_format.page_break_before = True
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run("Table of Contents")
    r.bold = True
    r.font.size = Pt(18)
    r.font.color.rgb = NAVY
    add_toc(doc)
    p = doc.add_paragraph()
    r = p.add_run(
        "Note: open this document in Microsoft Word, right-click the field above and "
        "choose \u201cUpdate Field \u2192 Update entire table\u201d to populate page numbers."
    )
    r.italic = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = MUTED


def build_section_1(doc):
    doc.add_heading("1. Project Overview", level=1)

    doc.add_heading("1.1 Introduction", level=2)
    para(doc,
         "This project implements a complete relational database for a retail bank that manages "
         "**branches, customers, employees, accounts, account ownership, transactions and loans**. "
         "The database is designed with the Enhanced Entity\u2013Relationship (EER) model, translated "
         "into twelve relations, normalised to **Boyce\u2013Codd Normal Form (BCNF)**, populated with "
         "realistic data, and hosted inside a single schema on **Oracle FreeSQL** \u2014 a browser-based "
         "Oracle Database service that requires no local installation.")
    para(doc,
         "On top of the database the project delivers a two-part application: a **Node.js + Express** "
         "REST API that talks to Oracle through the `oracledb` driver in **Thin mode**, and a "
         "**React + Axios** single-page dashboard that presents balances, branches, accounts, "
         "transactions, customers and loans, with a live city filter. The whole stack is documented "
         "in this report, including the exact steps a beginner needs to reproduce it on FreeSQL.")

    doc.add_heading("1.2 Objectives", level=2)
    for b in [
        "Model the banking domain with every EER construct required by the course: overlapping and disjoint specialisation, a union type, 1:1, 1:M and M:N relationships, a multivalued attribute and a composite attribute.",
        "Produce a relational schema that is in BCNF, with every functional dependency documented and every determinant proven to be a superkey.",
        "Enforce business rules at the database level using PRIMARY KEY, UNIQUE, FOREIGN KEY, CHECK constraints and triggers \u2014 not only in application code.",
        "Populate the schema with small but realistic data (Pakistani and international names, three cities) that exercises every query, including the join, aggregate, subquery, INTERSECT, MINUS and UNION queries.",
        "Demonstrate referential actions (ON DELETE CASCADE, ON DELETE SET NULL) and constraint failures (ORA-02290) with reproducible scripts.",
        "Expose the data through a parameterised, bind-variable REST API and a responsive dashboard.",
    ]:
        bullet(doc, b)

    doc.add_heading("1.3 Scope", level=2)
    para(doc, "**In scope:** schema design, normalisation, seed data, six analytical queries, four "
              "constraint demonstrations, the REST API and the dashboard. **Out of scope:** money "
              "movement (no debit/credit logic is applied to balances), authentication and authorisation, "
              "audit trails, and any Oracle administrative work \u2014 FreeSQL gives us a ready-made schema, "
              "so `CREATE DATABASE`, `CREATE USER`, tablespaces and DBA privileges are never used.")

    doc.add_heading("1.4 Three-Tier Architecture", level=2)
    para(doc,
         "The project follows the classic three-tier architecture. Each tier has one clear "
         "responsibility, which keeps the SQL out of the browser and the presentation logic out of the API.")
    data_table(
        doc,
        ["Tier", "Technology", "Responsibility", "Project artefacts"],
        [
            ["Presentation tier\n(client)",
             "React 18, Axios, Vite, plain CSS",
             "Renders KPIs, tables and the city filter; calls the REST API over HTTP; never sees SQL or credentials.",
             "frontend/src/App.jsx\nfrontend/src/api.js\nfrontend/src/index.css"],
            ["Application tier\n(server)",
             "Node.js 18+, Express 4, oracledb 6 (Thin mode), cors, dotenv",
             "Validates request parameters, executes parameterised SQL with bind variables, maps Oracle errors to JSON, manages the connection pool.",
             "backend/server.js\nbackend/db.js\nbackend/.env"],
            ["Data tier\n(database)",
             "Oracle Database 23ai on Oracle FreeSQL",
             "Stores the twelve relations, enforces keys, CHECK constraints, triggers and referential actions, and runs the six analytical queries.",
             "sql/schema.sql\nsql/data.sql\nsql/queries.sql"],
        ],
        widths=[1.25, 1.55, 2.35, 1.35],
        size=8.3,
        caption="Table 1.1 \u2014 Three-tier architecture and the artefacts that implement each tier.",
    )
    para(doc,
         "Communication is strictly one-directional: the browser issues `GET` requests to "
         "`http://localhost:5000/api/...`, Express opens a pooled connection to FreeSQL over TLS "
         "(`tcps://`), and Oracle returns rows that are serialised to JSON. No tier reaches past its "
         "neighbour, which is why the database can be re-hosted without touching the UI.")

    doc.add_heading("1.5 Verification Statement", level=2)
    para(doc,
         "To keep this report honest about what has and has not been executed, the following applies "
         "throughout:")
    data_table(
        doc,
        ["Item", "Status", "How it was verified"],
        [
            ["SQL scripts (schema, data, queries, constraint tests)",
             "Executed on Oracle 23ai Free",
             "All four scripts were run through `backend/scripts/run-sql.js` against a local Oracle Database 23ai Free instance: schema 25 statements OK, data 190 statements OK with the documented row counts, queries A\u2013F returned 6/3/7/3/3/24 rows, and the 4 constraint tests failed with the expected `ORA-02290`. The FreeSQL browser worksheet itself was not available for this run."],
            ["Expected query outputs shown in Section 7",
             "Confirmed on Oracle",
             "Produced by the local Oracle execution of the same scripts, so the row counts and values shown are the ones Oracle returns."],
            ["Backend API",
             "Built + syntax-checked",
             "`npm install` succeeded (oracledb 6.10.0, Thin mode confirmed), `node --check` passed on every file. The API was not started against a live FreeSQL schema."],
            ["React frontend",
             "Built",
             "`npm install` and `npm run build` succeeded; the production bundle compiled with no errors."],
            ["Report and diagrams",
             "Generated",
             "Produced programmatically from the same data dictionary used for the SQL scripts."],
        ],
        widths=[1.65, 1.25, 3.6],
        size=8.2,
        caption="Table 1.2 \u2014 What was actually executed, and what was only reviewed.",
    )


def build_section_2(doc):
    doc.add_heading("2. Oracle FreeSQL Setup (Beginner Walkthrough)", level=1)
    para(doc,
         "FreeSQL provides a shared Oracle Database instance and gives each learner **their own schema** "
         "inside it. Everything in this project is created inside that schema, so the entire setup is "
         "browser-only: there is nothing to install, no listener to configure and no `tnsnames.ora` to edit.")

    doc.add_heading("2.1 Create the account", level=2)
    for i, s in enumerate([
        "Open **https://freesql.com** in a modern browser and choose **Sign up** (or sign in with the account you already use for Oracle learning).",
        "Complete the short registration form and confirm the e-mail if you are asked to.",
        "After signing in you land on the workspace home page. This page is your entry point to the SQL worksheet and to the connection details.",
    ], 1):
        numbered(doc, s, i)

    doc.add_heading("2.2 Open the SQL worksheet", level=2)
    for s in [
        "From the workspace home page choose **SQL Worksheet** (sometimes labelled *Launch Worksheet* or *Open SQL*).",
        "A browser-based editor opens with a connection selector at the top. Confirm that the selected connection is **your own schema** \u2014 the name shown is the schema user that FreeSQL assigned to you (for example `FREESQL_12345` or a name you chose).",
        "Paste a script into the editor and press **Run Script** to execute the whole file, or **Run Statement** to execute only the statement under the cursor. Both buttons are in the worksheet toolbar.",
        "Results appear in a grid below the editor. Errors appear in the same panel with an `ORA-` code, which is exactly what Section 6.3 relies on.",
    ]:
        bullet(doc, s)

    doc.add_heading("2.3 Collect the connection details", level=2)
    para(doc,
         "Open **Connect to the Database** (also shown as *Connect \u2192 Connection Details* or the "
         "*Connect* tab). Three pieces of information are needed, and one of them must be generated:")
    data_table(
        doc,
        ["Setting", "Where it comes from", "Example shape"],
        [
            ["DB_USER", "The schema/user name shown at the top of the worksheet.", "FREESQL_12345"],
            ["DB_PASSWORD", "Click **Generate Password** (or *Reset Schema Password*) in the connection dialog, then copy it immediately \u2014 it is shown once.", "a long random string"],
            ["DB_CONNECT_STRING", "The **TCPS connect string** / *connection string* shown in the same dialog, in Easy Connect form.", "tcps://host:1522/service_name"],
        ],
        widths=[1.45, 3.35, 1.7],
        size=8.4,
        caption="Table 2.1 \u2014 The three values required by backend/.env.",
    )
    para(doc,
         "Copy the connect string **exactly** as displayed, including the `tcps://` prefix. FreeSQL "
         "requires TLS, and the Thin mode driver in `oracledb` 6 understands `tcps://` natively, so no "
         "Oracle Instant Client and no wallet download are needed. Put the three values into "
         "`backend/.env` (never into source code) using `backend/.env.example` as the template.")

    doc.add_heading("2.4 What \u201cfrom scratch\u201d means here", level=2)
    para(doc,
         "Because the schema already exists, \u201cbuilding the database from scratch\u201d means creating "
         "**all objects inside that schema**: twelve tables, three sequences, the constraints and the two "
         "triggers. The following statements are deliberately **never** used in this project, and none of "
         "the scripts require them:")
    for s in ["`CREATE DATABASE` \u2014 the instance already exists and is shared.",
              "`CREATE USER` / `GRANT DBA` \u2014 the schema user is provided by FreeSQL.",
              "`CREATE TABLESPACE` / `ALTER DATABASE` \u2014 storage is managed by the service.",
              "SQL*Plus-only commands (`SET`, `PROMPT`, `SPOOL`, `WHENEVER`, `CONNECT`, `/` as a SQL*Plus "
              "block terminator on its own) \u2014 the worksheet is not SQL*Plus, so the scripts use plain "
              "SQL and PL/SQL blocks terminated with `/`, which the worksheet understands."]:
        bullet(doc, s)
    para(doc,
         "`schema.sql` begins with a **re-runnable cleanup** that drops only this project\u2019s objects "
         "(the twelve tables, three sequences and two triggers) inside an anonymous PL/SQL block that "
         "ignores `ORA-00942` and `ORA-02289`. Running the file twice therefore never fails and never "
         "touches anything else in the schema.")

    doc.add_heading("2.5 Run the scripts, in this order", level=2)
    para(doc,
         "Open each file from the `sql/` folder, paste it into the worksheet and press **Run Script**. "
         "Wait for the confirmation message before moving to the next file.")
    data_table(
        doc,
        ["#", "File", "What it does", "Expected confirmation"],
        [
            ["1", "sql/schema.sql",
             "Drops this project\u2019s objects, then creates 3 sequences, 12 tables, all constraints, the ALTER TABLE steps and 2 triggers.",
             "\u201cTable created\u201d / \u201cSequence created\u201d / \u201cTrigger created\u201d for each object, and the verification queries at the end list 12 tables, 3 sequences and 2 triggers."],
            ["2", "sql/data.sql",
             "Inserts 30 persons, 16 customers, 18 phones, 8 employees, 3 branches, 14 accounts and their subtypes, 19 ownership rows, 5 initiators, 35 transactions and 8 loans; then runs the UPDATEs, the two DELETEs and COMMIT.",
             "\u201c30 rows inserted\u201d style messages, then the row-count query returns the final counts in Table 6.4."],
            ["3", "sql/queries.sql",
             "Runs Queries A\u2013F one after another.",
             "Six result grids; each has at least one row."],
            ["4", "sql/constraint_tests.sql",
             "Deliberately violates four CHECK constraints (plus two optional extras).",
             "Four `ORA-02290` errors. Run one statement at a time \u2014 running the whole file stops at the first error."],
        ],
        widths=[0.3, 1.45, 2.75, 2.0],
        size=8.0,
        caption="Table 2.2 \u2014 Execution order for the SQL scripts.",
    )

    doc.add_heading("2.6 Verify the result", level=2)
    para(doc, "Paste these read-only checks into the worksheet after each step. They are the fastest way "
              "to confirm that the objects exist exactly once and that the data landed correctly.")
    code_block(doc, """-- After schema.sql: 12 tables, 3 sequences, 2 triggers
SELECT COUNT(*) AS table_count FROM user_tables
WHERE  table_name IN ('PERSON','CUSTOMER','CUSTOMER_PHONE','EMPLOYEE','BRANCH',
                      'ACCOUNT','SAVINGS_ACCOUNT','CHECKING_ACCOUNT','ACCOUNT_OWNER',
                      'TRANSACTION_INITIATOR','TRANSACTION_LOG','LOAN');

SELECT sequence_name, last_number FROM user_sequences
WHERE  sequence_name IN ('SEQ_PERSON','SEQ_ACCOUNT','SEQ_TRANS');

SELECT trigger_name, status FROM user_triggers
WHERE  trigger_name IN ('TRG_SAVINGS_DISJOINT','TRG_CHECKING_DISJOINT');

-- After data.sql: the counts must match Table 6.2
SELECT COUNT(*) AS accounts FROM ACCOUNT;
SELECT COUNT(*) AS transactions FROM TRANSACTION_LOG;""")
    para(doc,
         "A quick sanity check on the circular foreign keys is also worth running, because those columns "
         "are filled by `UPDATE` rather than by `INSERT`:")
    code_block(doc, """SELECT b.BranchID, b.BranchName, b.ManagerID, e.BranchID AS EmployeeBranch
FROM   BRANCH b JOIN EMPLOYEE e ON e.EmployeeID = b.ManagerID;""")
    para(doc,
         "If a step fails, the most common causes are: running `data.sql` twice without re-running "
         "`schema.sql` (unique-key violations), a stale browser session pointing at a different "
         "connection, or a `DATE` literal rejected because of the session date format. The scripts avoid "
         "the last one entirely by using `TO_DATE('2026-10-05','YYYY-MM-DD')` everywhere.")

    doc.add_heading("2.7 Staying inside the free quota", level=2)
    para(doc,
         "The data set is intentionally small: 30 persons, 13 surviving accounts and 33 transactions occupy "
         "a few kilobytes, far below any free storage limit. Two habits keep it that way: the seed script "
         "is idempotent only after a schema re-run (so do not loop it), and `schema.sql` uses "
         "`DROP TABLE ... PURGE` so re-running the project does not leave recycle-bin copies behind.")


def build_section_3(doc):
    doc.add_heading("3. EER Design and Implementation", level=1)
    para(doc,
         "The conceptual model uses every EER construct required by the project brief. The table below "
         "maps each construct to the physical mechanism that enforces it, and the subsections that follow "
         "explain each one with a concrete row from the data set.")

    data_table(
        doc,
        ["EER construct", "Where it appears", "Physical enforcement"],
        [
            ["Disjoint specialisation (d)", "ACCOUNT \u2192 SAVINGS_ACCOUNT, CHECKING_ACCOUNT",
             "Separate subtype tables + `trg_savings_disjoint` / `trg_checking_disjoint` triggers"],
            ["Overlapping specialisation (o)", "PERSON \u2192 CUSTOMER, EMPLOYEE",
             "Two independent subtype tables, each with `PersonID UNIQUE`; a person may appear in both"],
            ["Union type / category (U)", "TRANSACTION_INITIATOR = Customer \u222a Employee",
             "`CustomerID` and `EmployeeID` both nullable, each UNIQUE, plus an exclusive-OR CHECK"],
            ["1:1 relationship", "EMPLOYEE manages BRANCH",
             "`BRANCH.ManagerID` UNIQUE + FK `ON DELETE SET NULL`"],
            ["1:M relationship", "BRANCH employs EMPLOYEE",
             "`EMPLOYEE.BranchID` added by `ALTER TABLE`, FK to BRANCH"],
            ["1:M relationship", "BRANCH holds ACCOUNT",
             "`ACCOUNT.BranchID NOT NULL`, FK to BRANCH"],
            ["M:N relationship", "ACCOUNT \u2194 PERSON",
             "`ACCOUNT_OWNER` associative table with composite PK and `OwnershipType`"],
            ["Multivalued attribute", "CUSTOMER.PHONE",
             "`CUSTOMER_PHONE(CustomerID, PhoneNumber)` with `PhoneType`"],
            ["Composite attribute", "BRANCH.ADDRESS",
             "`Street` and `City` columns; `City` also drives the dashboard filter"],
        ],
        widths=[1.45, 2.3, 2.75],
        size=8.3,
        caption="Table 3.1 \u2014 EER constructs and the mechanism that enforces each one.",
    )

    doc.add_heading("3.1 Overlapping specialisation: PERSON \u2192 CUSTOMER, EMPLOYEE", level=2)
    para(doc,
         "A person in the real world can be a customer, an employee, both, or neither (a prospect). The "
         "model therefore keeps **PERSON** as the supertype holding the attributes shared by everyone "
         "(name, date of birth) and creates two subtype tables, each holding only what is specific to that "
         "role. The specialisation is **overlapping** because nothing prevents one person from occupying "
         "both subtypes.")
    para(doc,
         "Each subtype declares `PersonID UNIQUE NOT NULL` with a foreign key to `PERSON`. The `UNIQUE` "
         "constraint is what makes the relationship one-to-one from the subtype side: a person can have at "
         "most one customer record and at most one employee record, but the two tables are independent, so "
         "a person can appear in both.")
    code_block(doc, """CREATE TABLE CUSTOMER (
    CustomerID NUMBER(10) PRIMARY KEY,
    PersonID   NUMBER(10) NOT NULL,
    Email      VARCHAR2(100),
    CONSTRAINT uq_customer_person UNIQUE (PersonID),
    CONSTRAINT uq_customer_email  UNIQUE (Email),
    CONSTRAINT fk_customer_person FOREIGN KEY (PersonID) REFERENCES PERSON(PersonID)
);

CREATE TABLE EMPLOYEE (
    EmployeeID NUMBER(10)    PRIMARY KEY,
    PersonID   NUMBER(10)    NOT NULL,
    HireDate   DATE          NOT NULL,
    Salary     NUMBER(12,2)  NOT NULL,
    CONSTRAINT uq_employee_person UNIQUE (PersonID),
    CONSTRAINT chk_employee_salary CHECK (Salary > 0),
    CONSTRAINT fk_employee_person FOREIGN KEY (PersonID) REFERENCES PERSON(PersonID)
);""")
    para(doc, "**Example from the data:** `PersonID = 1` (Ahmed Khan) appears in **both** subtypes \u2014 "
              "he is customer 101 with e-mail `ahmed.khan@pakbankmail.pk` and employee 201, hired "
              "2020-01-15 on a salary of 185,000. `PersonID = 12` (Kenji Takahashi) appears in neither, "
              "which the model permits because both relationships are optional. Query F in Section 7 "
              "returns Ahmed twice, once as `Customer` and once as `Employee`, which is the visible proof "
              "that the specialisation overlaps.")

    doc.add_heading("3.2 Disjoint specialisation: ACCOUNT \u2192 SAVINGS_ACCOUNT, CHECKING_ACCOUNT", level=2)
    para(doc,
         "Every account is either a savings account or a checking account \u2014 never both, never neither. "
         "The supertype **ACCOUNT** holds the attributes common to all accounts (`AccountNo`, `BranchID`, "
         "`Balance`); the subtypes hold the attributes that only make sense for their kind "
         "(`InterestRate` for savings, `OverdraftLimit` for checking).")
    para(doc,
         "A foreign key alone cannot express disjointness: it would happily allow account 1001 to have "
         "both a savings row and a checking row. Two `BEFORE INSERT OR UPDATE` triggers close that gap. "
         "Each trigger looks into the *other* subtype table and raises `ORA-20001` / `ORA-20002` if the "
         "account number is already present there.")
    code_block(doc, """CREATE OR REPLACE TRIGGER trg_savings_disjoint
BEFORE INSERT OR UPDATE OF AccountNo ON SAVINGS_ACCOUNT
FOR EACH ROW
DECLARE
    v_cnt NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_cnt
    FROM   CHECKING_ACCOUNT
    WHERE  AccountNo = :NEW.AccountNo;

    IF v_cnt > 0 THEN
        RAISE_APPLICATION_ERROR(-20001,
            'Disjointness violation: Account ' || :NEW.AccountNo ||
            ' already exists in CHECKING_ACCOUNT.');
    END IF;
END;
/""")
    para(doc,
         "**Example from the data:** accounts 1000, 1002, 1004, 1006, 1008, 1010 and 1012 exist only in "
         "`SAVINGS_ACCOUNT` (interest rates 8.50, 9.00, 7.75, 8.25, 9.25, 7.50 and 8.75); accounts 1001, "
         "1003, 1005, 1007, 1009, 1011 and 1013 exist only in `CHECKING_ACCOUNT` (overdraft limits 50,000, "
         "30,000, 25,000, 20,000, 60,000, 35,000 and 15,000). Bonus Test 5 in Section 6.3 "
         "tries to insert account 1001 into `SAVINGS_ACCOUNT` and is rejected by the trigger, which is the "
         "only place where a plain foreign key would have allowed the mistake.")

    doc.add_heading("3.3 Union type: TRANSACTION_INITIATOR", level=2)
    para(doc,
         "A transaction can be initiated either by a customer or by an employee. Neither subtype is a "
         "natural parent of the other, so the model introduces a **category** (union type): "
         "`TRANSACTION_INITIATOR` is the union of `CUSTOMER` and `EMPLOYEE`. Each row carries an "
         "`InitiatorID` and exactly one of the two foreign keys.")
    code_block(doc, """CREATE TABLE TRANSACTION_INITIATOR (
    InitiatorID NUMBER(10) PRIMARY KEY,
    CustomerID  NUMBER(10),
    EmployeeID  NUMBER(10),
    CONSTRAINT uq_init_customer UNIQUE (CustomerID),
    CONSTRAINT uq_init_employee UNIQUE (EmployeeID),
    CONSTRAINT fk_init_customer FOREIGN KEY (CustomerID) REFERENCES CUSTOMER(CustomerID),
    CONSTRAINT fk_init_employee FOREIGN KEY (EmployeeID) REFERENCES EMPLOYEE(EmployeeID),
    CONSTRAINT chk_init_xor CHECK (
        (CustomerID IS NOT NULL AND EmployeeID IS NULL) OR
        (CustomerID IS NULL AND EmployeeID IS NOT NULL)
    )
);""")
    para(doc,
         "The CHECK constraint is a true exclusive-OR: the two `IS NOT NULL` tests cannot both hold, and "
         "the two `IS NULL` tests cannot both hold. The `UNIQUE` constraints additionally guarantee that a "
         "given customer or employee has at most one initiator identity, so the mapping is 1:1 in both "
         "directions. `TRANSACTION_LOG.InitiatorID` is added later by `ALTER TABLE` and points here, "
         "completing the 1:M relationship \u201cone initiator, many transactions\u201d.")
    para(doc,
         "**Example from the data:** initiator 301 \u2192 customer 101 (Ahmed Khan), initiator 302 \u2192 "
         "employee 202 (Elena Rostova), initiator 303 \u2192 customer 103 (Bilal Siddiqui). Constraint "
         "Test 4 tries to set both columns at once and fails with `ORA-02290`; Bonus Test 6 tries to set "
         "neither and fails the same way.")

    doc.add_heading("3.4 One-to-one: EMPLOYEE manages BRANCH", level=2)
    para(doc,
         "A branch has at most one manager and a manager manages at most one branch. The relationship is "
         "stored on `BRANCH` as `ManagerID`, made one-to-one by a `UNIQUE` constraint, and defined with "
         "`ON DELETE SET NULL` so that removing an employee leaves the branch managerless instead of "
         "blocking the delete or destroying the branch.")
    code_block(doc, """CONSTRAINT uq_branch_manager UNIQUE (ManagerID),
CONSTRAINT fk_branch_manager FOREIGN KEY (ManagerID)
    REFERENCES EMPLOYEE(EmployeeID) ON DELETE SET NULL""")
    para(doc,
         "**Example from the data:** branch 1 (Islamabad Blue Area) is managed by employee 201, branch 2 "
         "(Lahore Gulberg) by employee 202 and branch 3 (Karachi Clifton) by employee 203. Because "
         "`ManagerID` is unique, a second attempt to make employee 201 manage another branch fails with "
         "`ORA-00001`, which is the correct behaviour for a 1:1 relationship.")

    doc.add_heading("3.5 One-to-many: BRANCH employs EMPLOYEE", level=2)
    para(doc,
         "One branch employs many employees, and each employee belongs to one branch. The foreign key "
         "belongs on the many side (`EMPLOYEE.BranchID`). This creates a **circular dependency**: "
         "`BRANCH.ManagerID` points at `EMPLOYEE`, while `EMPLOYEE.BranchID` points back at `BRANCH`. "
         "Oracle cannot create either table if both foreign keys are declared inline, so the columns are "
         "staged:")
    for idx, s in enumerate([
        "Create `EMPLOYEE` **without** `BranchID`.",
              "Create `BRANCH` **with** `ManagerID` referencing `EMPLOYEE`.",
              "`ALTER TABLE EMPLOYEE ADD (BranchID ... REFERENCES BRANCH(BranchID))`.",
              "Insert both tables with the linking columns `NULL`, then fill them with `UPDATE` statements "
              "(Section 6.2)."], 1):
        numbered(doc, s, idx)
    code_block(doc, """ALTER TABLE EMPLOYEE
    ADD (
        BranchID NUMBER(10),
        CONSTRAINT fk_employee_branch FOREIGN KEY (BranchID)
            REFERENCES BRANCH(BranchID) ON DELETE SET NULL
    );""")
    para(doc,
         "**Example from the data:** employee 201 \u2192 branch 1, employee 202 \u2192 branch 2, "
         "employee 203 \u2192 branch 3. The relationship is optional (`BranchID` is nullable) precisely so "
         "that the bootstrap insert can happen before the branch exists.")

    doc.add_heading("3.6 One-to-many: BRANCH holds ACCOUNT", level=2)
    para(doc,
         "Every account is opened at exactly one branch, and a branch holds many accounts. Unlike the "
         "employee relationship this one is **mandatory on the many side**, so `ACCOUNT.BranchID` is "
         "`NOT NULL` and there is no `SET NULL` action \u2014 deleting a branch that still holds accounts is "
         "refused, which protects the ledger. **Example:** branch 1 holds accounts 1000, 1001, 1006, "
         "1007 and 1012; branch 2 holds 1002, 1003, 1008, 1009 and 1013; branch 3 holds 1004, 1010 and "
         "1011 after 1005 is deleted by design.")

    doc.add_heading("3.7 Many-to-many: ACCOUNT \u2194 PERSON through ACCOUNT_OWNER", level=2)
    para(doc,
         "A person can own several accounts and an account can have several owners (joint accounts). The "
         "M:N relationship becomes the associative table `ACCOUNT_OWNER`, whose composite primary key "
         "`(AccountNo, PersonID)` prevents the same person from being recorded twice on the same account. "
         "`OwnershipType` is an attribute **of the relationship**, not of the person, which is why it lives "
         "here and not in `PERSON`.")
    code_block(doc, """CREATE TABLE ACCOUNT_OWNER (
    AccountNo     NUMBER(10)   NOT NULL,
    PersonID      NUMBER(10)   NOT NULL,
    OwnershipType VARCHAR2(10) NOT NULL,
    CONSTRAINT pk_account_owner PRIMARY KEY (AccountNo, PersonID),
    CONSTRAINT chk_ownership_type CHECK (OwnershipType IN ('Primary','Joint')),
    CONSTRAINT fk_owner_acct   FOREIGN KEY (AccountNo) REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE,
    CONSTRAINT fk_owner_person FOREIGN KEY (PersonID)  REFERENCES PERSON(PersonID)  ON DELETE CASCADE
);""")
    para(doc,
         "**Example from the data:** account 1000 is owned by person 1 (Primary) and person 5 (Joint); "
         "account 1005 is owned by person 7 (Primary) and person 10 (Joint). When account 1005 is deleted, "
         "both ownership rows disappear automatically through `ON DELETE CASCADE`.")

    doc.add_heading("3.8 Multivalued attribute: CUSTOMER.PHONE", level=2)
    para(doc,
         "A customer may have several phone numbers, so the attribute is multivalued and cannot be stored "
         "in a single column without violating 1NF. It is moved into `CUSTOMER_PHONE`, keyed by "
         "`(CustomerID, PhoneNumber)`, with `PhoneType` restricted to `Mobile`, `Home` or `Work`. The same "
         "number may legitimately appear for two different customers (for example a shared office line), "
         "which is why the key is the pair rather than the number alone.")
    para(doc,
         "**Example from the data:** eighteen numbers are inserted; customer 102 has a mobile and a work "
         "landline, and the landline `051-2278899` is removed by the simple `DELETE` demonstration, "
         "leaving **seventeen** rows. Customer 101 keeps `+92-300-5112233` (Mobile) and `051-2824411` (Work).")

    doc.add_heading("3.9 Composite attribute: BRANCH.ADDRESS", level=2)
    para(doc,
         "The address of a branch is not atomic: it has a street part and a city part. The model stores "
         "the two components as separate columns, `Street` and `City`, which keeps the attribute composite "
         "at the conceptual level while remaining flat at the relational level \u2014 the standard way to "
         "represent a composite attribute in a relational schema.")
    para(doc,
         "Splitting the address pays off immediately: `City` becomes a usable grouping and filtering "
         "column. Query B groups balances by `City`, Query A filters on `City = 'Islamabad'`, and the "
         "dashboard\u2019s city dropdown is driven by the distinct values of this single column.")

    doc.add_heading("3.10 Cardinality Summary", level=2)
    data_table(
        doc,
        ["Relationship", "Type", "Implementation", "Example from the data"],
        [
            ["EMPLOYEE manages BRANCH", "1:1", "BRANCH.ManagerID UNIQUE, SET NULL", "201 \u2192 branch 1"],
            ["BRANCH employs EMPLOYEE", "1:M", "EMPLOYEE.BranchID (ALTER TABLE)", "branch 2 \u2192 202"],
            ["BRANCH holds ACCOUNT", "1:M", "ACCOUNT.BranchID NOT NULL", "branch 3 \u2192 1004"],
            ["PERSON owns ACCOUNT", "M:N", "ACCOUNT_OWNER (composite PK)", "1000 \u2194 persons 1, 5"],
            ["CUSTOMER has PHONE", "1:M", "CUSTOMER_PHONE (multivalued)", "102 \u2192 1 number left"],
            ["INITIATOR signs TRANSACTION", "1:M", "TRANSACTION_LOG.InitiatorID (ALTER TABLE)", "302 \u2192 9 rows"],
            ["BRANCH issues LOAN", "1:M", "LOAN.BranchID NOT NULL", "branch 1 \u2192 loan 7001"],
            ["PERSON borrows LOAN", "1:M", "LOAN.PersonID NOT NULL", "person 11 \u2192 loan 7003"],
        ],
        widths=[1.85, 0.6, 2.25, 1.8],
        size=8.2,
        caption="Table 3.2 \u2014 All relationships with their cardinality and a live example.",
    )


def build_section_4(doc):
    doc.add_heading("4. Relational Schema", level=1)
    para(doc,
         "The EER model maps to twelve relations. Primary keys are underlined in the source scripts and "
         "marked **PK** below; foreign keys are marked **FK**, unique keys **UK**. Every table lives in the "
         "FreeSQL schema of the project, so no schema prefix is required in the scripts.")

    doc.add_heading("4.1 Table Definitions", level=2)
    data_table(
        doc,
        ["#", "Table", "Columns (key roles)", "Constraints worth noting"],
        [
            ["1", "PERSON", "**PersonID** PK, FirstName, LastName, DOB",
             "Names NOT NULL; supertype for both specialisations"],
            ["2", "CUSTOMER", "**CustomerID** PK, PersonID FK+UK, Email UK",
             "PersonID UNIQUE \u2192 at most one customer record per person"],
            ["3", "CUSTOMER_PHONE", "**CustomerID** PK+FK, **PhoneNumber** PK, PhoneType",
             "Composite PK; FK CASCADE; PhoneType IN (Mobile, Home, Work)"],
            ["4", "EMPLOYEE", "**EmployeeID** PK, PersonID FK+UK, HireDate, Salary, BranchID FK",
             "Salary > 0; BranchID added by ALTER TABLE"],
            ["5", "BRANCH", "**BranchID** PK, BranchName, Street, City, ManagerID FK+UK",
             "ManagerID UNIQUE (1:1), FK ON DELETE SET NULL"],
            ["6", "ACCOUNT", "**AccountNo** PK, BranchID FK, Balance",
             "BranchID NOT NULL; Balance DEFAULT 0 CHECK >= 0"],
            ["7", "SAVINGS_ACCOUNT", "**AccountNo** PK+FK, InterestRate",
             "FK CASCADE; InterestRate >= 0; disjoint trigger"],
            ["8", "CHECKING_ACCOUNT", "**AccountNo** PK+FK, OverdraftLimit",
             "FK CASCADE; OverdraftLimit DEFAULT 0 CHECK >= 0; disjoint trigger"],
            ["9", "ACCOUNT_OWNER", "**AccountNo** PK+FK, **PersonID** PK+FK, OwnershipType",
             "Composite PK; both FKs CASCADE; OwnershipType IN (Primary, Joint)"],
            ["10", "TRANSACTION_INITIATOR", "**InitiatorID** PK, CustomerID FK+UK, EmployeeID FK+UK",
             "Exclusive-OR CHECK over the two FKs"],
            ["11", "TRANSACTION_LOG", "**TransID** PK, AccountNo FK, TransDate, Amount, TransType, InitiatorID FK",
             "Amount > 0; TransType IN (Deposit, Withdrawal, Transfer); FK CASCADE; InitiatorID via ALTER TABLE"],
            ["12", "LOAN", "**LoanNo** PK, BranchID FK, PersonID FK, Amount, InterestRate",
             "Amount > 0; InterestRate >= 0; both FKs NOT NULL"],
        ],
        widths=[0.28, 1.25, 2.35, 2.6],
        size=7.9,
        caption="Table 4.1 \u2014 The twelve relations with keys and constraints.",
    )

    doc.add_heading("4.2 Sequences", level=2)
    para(doc,
         "Three sequences generate surrogate keys. `NOCACHE` is used deliberately: with a small teaching "
         "data set, gap-free and predictable identifiers matter more than the tiny performance gain of "
         "caching, and `last_number` then always reflects the next value to be issued.")
    data_table(
        doc,
        ["Sequence", "Start", "Increment", "Used by", "Values issued in data.sql"],
        [
            ["SEQ_PERSON", "1", "1", "PERSON.PersonID", "1 \u2013 30"],
            ["SEQ_ACCOUNT", "1000", "1", "ACCOUNT.AccountNo", "1000 \u2013 1013"],
            ["SEQ_TRANS", "5000", "1", "TRANSACTION_LOG.TransID", "5000 \u2013 5034"],
        ],
        widths=[1.35, 0.7, 0.85, 1.85, 1.75],
        size=8.4,
        caption="Table 4.2 \u2014 Sequences and the identifiers they produced.",
    )
    para(doc,
         "`CUSTOMER`, `EMPLOYEE`, `BRANCH`, `TRANSACTION_INITIATOR` and `LOAN` use explicit, readable "
         "identifiers (101\u2013107, 201\u2013203, 1\u20133, 301\u2013303, 7001\u20137003) because they are "
         "referenced by hand in the scripts and in the report. Mixing the two styles is a deliberate "
         "readability choice, not an oversight.")

    doc.add_heading("4.3 Resolving the Circular Dependency", level=2)
    para(doc,
         "`BRANCH.ManagerID \u2192 EMPLOYEE` and `EMPLOYEE.BranchID \u2192 BRANCH` form a cycle, and "
         "`TRANSACTION_LOG.InitiatorID \u2192 TRANSACTION_INITIATOR` is added late for the same reason "
         "(the initiator references customers and employees, which reference persons and branches). The "
         "creation order is therefore:")
    code_block(doc, """PERSON
  \u2192 CUSTOMER            (FK \u2192 PERSON)
  \u2192 CUSTOMER_PHONE      (FK \u2192 CUSTOMER)
  \u2192 EMPLOYEE            (FK \u2192 PERSON, no BranchID yet)
  \u2192 BRANCH              (FK \u2192 EMPLOYEE)
  \u2192 ALTER TABLE EMPLOYEE ADD BranchID (FK \u2192 BRANCH)      -- cycle closed
  \u2192 ACCOUNT             (FK \u2192 BRANCH)
  \u2192 SAVINGS_ACCOUNT     (FK \u2192 ACCOUNT)
  \u2192 CHECKING_ACCOUNT    (FK \u2192 ACCOUNT)
  \u2192 ACCOUNT_OWNER       (FK \u2192 ACCOUNT, PERSON)
  \u2192 TRANSACTION_INITIATOR (FK \u2192 CUSTOMER, EMPLOYEE)
  \u2192 TRANSACTION_LOG     (FK \u2192 ACCOUNT)
  \u2192 ALTER TABLE TRANSACTION_LOG ADD InitiatorID (FK \u2192 TRANSACTION_INITIATOR)
  \u2192 LOAN                (FK \u2192 BRANCH, PERSON)""")
    para(doc,
         "The same order is used in reverse when dropping objects, which is why `schema.sql` drops "
         "`LOAN` first and `PERSON` last. `DROP TABLE ... CASCADE CONSTRAINTS` makes the cleanup tolerant "
         "of any ordering mistake, but the explicit order keeps the intent clear.")

    doc.add_heading("4.4 Referential Actions", level=2)
    data_table(
        doc,
        ["Child column", "Parent", "On delete", "Why"],
        [
            ["SAVINGS_ACCOUNT.AccountNo", "ACCOUNT", "CASCADE", "A savings detail row is meaningless without its account."],
            ["CHECKING_ACCOUNT.AccountNo", "ACCOUNT", "CASCADE", "Same for checking."],
            ["ACCOUNT_OWNER.AccountNo", "ACCOUNT", "CASCADE", "Ownership disappears with the account."],
            ["ACCOUNT_OWNER.PersonID", "PERSON", "CASCADE", "A deleted person cannot keep owning accounts."],
            ["CUSTOMER_PHONE.CustomerID", "CUSTOMER", "CASCADE", "Phone numbers belong to the customer record."],
            ["TRANSACTION_LOG.AccountNo", "ACCOUNT", "CASCADE", "Closing an account removes its history rows (simplification, see 5.7)."],
            ["TRANSACTION_LOG.InitiatorID", "TRANSACTION_INITIATOR", "SET NULL", "The transaction survives if the initiator record is removed."],
            ["BRANCH.ManagerID", "EMPLOYEE", "SET NULL", "The branch survives a manager leaving."],
            ["EMPLOYEE.BranchID", "BRANCH", "SET NULL", "An employee can be reassigned rather than deleted."],
            ["ACCOUNT.BranchID", "BRANCH", "(restrict)", "A branch with accounts cannot be deleted \u2014 protects the ledger."],
            ["LOAN.BranchID / PersonID", "BRANCH / PERSON", "(restrict)", "Loans must always keep a valid branch and borrower."],
            ["CUSTOMER.PersonID / EMPLOYEE.PersonID", "PERSON", "(restrict)", "A person with role records must be cleaned up explicitly."],
            ["TRANSACTION_INITIATOR.CustomerID / EmployeeID", "CUSTOMER / EMPLOYEE", "(restrict)", "An initiator identity must point at a real role record."],
        ],
        widths=[1.85, 1.15, 0.85, 2.65],
        size=7.9,
        caption="Table 4.3 \u2014 Referential actions and their justification.",
    )
