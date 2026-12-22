"""Sections 6 and 7 - implementation and queries."""
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from rpt_helpers import data_table, code_block, cap, para, bullet, numbered, page_break


def build_section_6(doc):
    doc.add_heading("6. Database Implementation", level=1)
    para(doc,
         "Implementation is split across four scripts. `schema.sql` creates the structure, `data.sql` "
         "seeds and manipulates the data, `queries.sql` holds the six analytical queries, and "
         "`constraint_tests.sql` contains only statements that are *expected* to fail.")

    doc.add_heading("6.1 DDL Highlights", level=2)
    para(doc, "The full script is in `sql/schema.sql`; the parts that carry the design decisions are shown "
              "here. Note the use of named constraints throughout \u2014 a named constraint produces a readable "
              "error message and can be dropped or disabled by name later.")
    code_block(doc, """-- Safe, re-runnable cleanup: drops ONLY this project's objects
BEGIN
    FOR tbl IN (SELECT column_value AS table_name
                FROM TABLE(SYS.ODCIVARCHAR2LIST('LOAN','TRANSACTION_LOG',
                     'TRANSACTION_INITIATOR','ACCOUNT_OWNER','CHECKING_ACCOUNT',
                     'SAVINGS_ACCOUNT','ACCOUNT','CUSTOMER_PHONE','CUSTOMER',
                     'BRANCH','EMPLOYEE','PERSON'))) LOOP
        BEGIN
            EXECUTE IMMEDIATE 'DROP TABLE "' || tbl.table_name ||
                              '" CASCADE CONSTRAINTS PURGE';
        EXCEPTION WHEN OTHERS THEN
            IF SQLCODE != -942 THEN RAISE; END IF;   -- -942 = table does not exist
        END;
    END LOOP;
END;
/

-- Sequences
CREATE SEQUENCE seq_person  START WITH 1    INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_account START WITH 1000 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_trans   START WITH 5000 INCREMENT BY 1 NOCACHE NOCYCLE;""")
    para(doc, "The circular foreign keys are staged with `ALTER TABLE`, and the transaction table receives "
              "its initiator reference the same way:")
    code_block(doc, """ALTER TABLE EMPLOYEE
    ADD (BranchID NUMBER(10),
         CONSTRAINT fk_employee_branch FOREIGN KEY (BranchID)
             REFERENCES BRANCH(BranchID) ON DELETE SET NULL);

ALTER TABLE TRANSACTION_LOG
    ADD (InitiatorID NUMBER(10),
         CONSTRAINT fk_trans_initiator FOREIGN KEY (InitiatorID)
             REFERENCES TRANSACTION_INITIATOR(InitiatorID) ON DELETE SET NULL);""")

    doc.add_heading("6.2 Constraint Inventory", level=2)
    para(doc, "Forty-five named constraints (12 primary keys, 6 unique keys, 16 foreign keys and 11 "
              "check constraints) plus two triggers enforce the business rules. Every constraint is named "
              "explicitly, so Oracle error messages are readable. The table groups them by the rule they "
              "protect rather than by creation order.")
    data_table(
        doc,
        ["Constraint", "Table", "Type", "Rule enforced"],
        [
            ["pk_person / pk_customer / pk_employee / pk_branch / pk_account / pk_savings / pk_checking / pk_trans / pk_loan / pk_init", "\u2014", "PRIMARY KEY", "Row identity on all twelve relations"],
            ["pk_account_owner", "ACCOUNT_OWNER", "PRIMARY KEY (composite)", "One ownership row per account\u2013person pair"],
            ["pk_customer_phone", "CUSTOMER_PHONE", "PRIMARY KEY (composite)", "One row per customer and phone number"],
            ["uq_customer_person", "CUSTOMER", "UNIQUE", "At most one customer record per person"],
            ["uq_employee_person", "EMPLOYEE", "UNIQUE", "At most one employee record per person"],
            ["uq_customer_email", "CUSTOMER", "UNIQUE", "E-mail addresses are bank-wide unique"],
            ["uq_branch_manager", "BRANCH", "UNIQUE", "1:1 manages relationship"],
            ["uq_init_customer / uq_init_employee", "TRANSACTION_INITIATOR", "UNIQUE", "One initiator identity per role record"],
            ["fk_customer_person / fk_employee_person", "CUSTOMER / EMPLOYEE", "FOREIGN KEY", "Subtype must reference a real person"],
            ["fk_employee_branch", "EMPLOYEE", "FOREIGN KEY (ALTER TABLE)", "Employee belongs to a branch"],
            ["fk_branch_manager", "BRANCH", "FOREIGN KEY + SET NULL", "Manager must be a real employee"],
            ["fk_acct_branch", "ACCOUNT", "FOREIGN KEY (NOT NULL)", "Account must belong to a branch"],
            ["fk_savings_acct / fk_checking_acct", "Subtypes", "FOREIGN KEY + CASCADE", "Subtype row needs its supertype row"],
            ["fk_owner_acct / fk_owner_person", "ACCOUNT_OWNER", "FOREIGN KEY + CASCADE", "Ownership needs a real account and person"],
            ["fk_custphone_customer", "CUSTOMER_PHONE", "FOREIGN KEY + CASCADE", "Phone needs a real customer"],
            ["fk_init_customer / fk_init_employee", "TRANSACTION_INITIATOR", "FOREIGN KEY", "Initiator must reference a real role record"],
            ["fk_trans_acct", "TRANSACTION_LOG", "FOREIGN KEY + CASCADE", "Transaction needs a real account"],
            ["fk_trans_initiator", "TRANSACTION_LOG", "FOREIGN KEY (ALTER TABLE)", "Transaction may reference an initiator"],
            ["fk_loan_branch / fk_loan_person", "LOAN", "FOREIGN KEY (NOT NULL)", "Loan needs a branch and a borrower"],
            ["chk_acct_balance", "ACCOUNT", "CHECK", "`Balance >= 0`"],
            ["chk_savings_rate", "SAVINGS_ACCOUNT", "CHECK", "`InterestRate >= 0`"],
            ["chk_checking_overdraft", "CHECKING_ACCOUNT", "CHECK", "`OverdraftLimit >= 0`"],
            ["chk_employee_salary", "EMPLOYEE", "CHECK", "`Salary > 0`"],
            ["chk_trans_amount", "TRANSACTION_LOG", "CHECK", "`Amount > 0`"],
            ["chk_trans_type", "TRANSACTION_LOG", "CHECK", "`TransType IN (Deposit, Withdrawal, Transfer)`"],
            ["chk_phone_type", "CUSTOMER_PHONE", "CHECK", "`PhoneType IN (Mobile, Home, Work)`"],
            ["chk_ownership_type", "ACCOUNT_OWNER", "CHECK", "`OwnershipType IN (Primary, Joint)`"],
            ["chk_init_xor", "TRANSACTION_INITIATOR", "CHECK", "Exactly one of the two FKs is non-null"],
            ["chk_loan_amount / chk_loan_rate", "LOAN", "CHECK", "`Amount > 0`, `InterestRate >= 0`"],
            ["trg_savings_disjoint / trg_checking_disjoint", "Subtypes", "TRIGGER", "Disjoint specialisation (ORA-20001 / ORA-20002)"],
        ],
        widths=[2.2, 1.35, 1.45, 1.5],
        size=7.3,
        caption="Table 6.1 \u2014 Constraint inventory grouped by the rule it enforces.",
    )

    doc.add_heading("6.3 DML Operations", level=2)
    para(doc, "`data.sql` inserts the seed data, then performs the `UPDATE` statements that resolve the "
              "circular foreign keys, and finally the two `DELETE` demonstrations. Every `DATE` literal is "
              "wrapped in `TO_DATE(...,'YYYY-MM-DD')` so the script is independent of the session\u2019s "
              "`NLS_DATE_FORMAT`.")
    data_table(
        doc,
        ["Operation", "Rows", "Detail"],
        [
            ["INSERT PERSON", "30", "Pakistani and international names; `SEQ_PERSON` issues 1\u201330"],
            ["INSERT CUSTOMER", "16", "Customers 101\u2013116 linked to persons 1\u20137, 14\u201318, 21\u201323 and 25"],
            ["INSERT CUSTOMER_PHONE", "18", "Mobiles, home and work numbers; one is deleted below"],
            ["INSERT EMPLOYEE", "8", "Employees 201\u2013208; `BranchID` left NULL for the bootstrap"],
            ["INSERT BRANCH", "3", "Islamabad, Lahore, Karachi; `ManagerID` left NULL"],
            ["INSERT ACCOUNT", "14", "`SEQ_ACCOUNT` issues 1000\u20131013"],
            ["INSERT SAVINGS_ACCOUNT", "7", "1000, 1002, 1004, 1006, 1008, 1010, 1012"],
            ["INSERT CHECKING_ACCOUNT", "7", "1001, 1003, 1005, 1007, 1009, 1011, 1013"],
            ["INSERT ACCOUNT_OWNER", "19", "Five accounts have two owners each (`Primary` + `Joint`)"],
            ["INSERT TRANSACTION_INITIATOR", "5", "Four customers and two employees in total (mixed union)"],
            ["INSERT TRANSACTION_LOG", "35", "`SEQ_TRANS` issues 5000\u20135034; initiators linked afterwards"],
            ["INSERT LOAN", "8", "Spread across all three branches"],
            ["UPDATE BRANCH (managers)", "3", "`SET ManagerID` for branches 1, 2, 3"],
            ["UPDATE EMPLOYEE (branches)", "8", "`SET BranchID` for employees 201\u2013208"],
            ["UPDATE TRANSACTION_LOG (initiators)", "35", "Five statements: 4 \u2192 301, 9 \u2192 302, 4 \u2192 303, 7 \u2192 304, 11 \u2192 305"],
            ["DELETE (simple)", "1", "Removes the obsolete landline `051-2278899` of customer 102"],
            ["DELETE (cascade demo)", "1 + 5", "Deleting account 1005 cascades to 1 checking row, 2 owners and 2 transactions"],
            ["COMMIT", "\u2014", "Makes the final state permanent"],
        ],
        widths=[2.0, 0.75, 3.75],
        size=7.9,
        caption="Table 6.2 \u2014 Every DML operation in data.sql.",
    )

    doc.add_heading("6.4 The Cascade Demonstration", level=2)
    para(doc, "The second delete is the interesting one. A single statement removes the account:")
    code_block(doc, """DELETE FROM ACCOUNT WHERE AccountNo = 1005;""")
    para(doc, "Oracle then applies the referential actions declared in the schema, without any application "
              "code:")
    data_table(
        doc,
        ["Child table", "Action", "Rows removed", "Surviving parent rows"],
        [
            ["CHECKING_ACCOUNT", "ON DELETE CASCADE", "1 (account 1005, limit 25,000)", "\u2014"],
            ["ACCOUNT_OWNER", "ON DELETE CASCADE", "2 (person 7 Primary, person 10 Joint)", "Persons 7 and 10 still exist"],
            ["TRANSACTION_LOG", "ON DELETE CASCADE", "2 (TransID 5008, 5009)", "\u2014"],
            ["PERSON", "no action", "0", "All 30 persons remain"],
            ["BRANCH", "no action", "0", "All 3 branches remain"],
        ],
        widths=[1.45, 1.55, 2.15, 1.35],
        size=8.2,
        caption="Table 6.3 \u2014 Effect of deleting account 1005.",
    )
    para(doc, "The result is the row-count state used by every query in Section 7:")
    data_table(
        doc,
        ["Table", "Rows", "Table", "Rows"],
        [
            ["PERSON", "30", "SAVINGS_ACCOUNT", "7"],
            ["CUSTOMER", "16", "CHECKING_ACCOUNT", "6"],
            ["CUSTOMER_PHONE", "17", "ACCOUNT_OWNER", "17"],
            ["EMPLOYEE", "8", "TRANSACTION_INITIATOR", "5"],
            ["BRANCH", "3", "TRANSACTION_LOG", "33"],
            ["ACCOUNT", "13", "LOAN", "8"],
        ],
        widths=[1.9, 0.8, 2.4, 0.8],
        size=8.4,
        caption="Table 6.4 \u2014 Final row counts after all deletes and COMMIT.",
    )
    para(doc, "Note the asymmetry that makes the demonstration instructive: **30 persons but only 13 accounts**. "
              "Persons 7 and 10 lost their account but not their identity, which is exactly the behaviour "
              "`ACCOUNT_OWNER`\u2019s `ON DELETE CASCADE` is supposed to produce.")

    doc.add_heading("6.5 Constraint Tests", level=2)
    para(doc, "`constraint_tests.sql` contains statements that must fail. They are kept in a separate file "
              "so that the seed script never aborts, and they are run one at a time because the worksheet "
              "stops at the first error. Each test targets one rule:")
    data_table(
        doc,
        ["#", "Test", "Statement (abridged)", "Expected error", "Rule protected"],
        [
            ["1", "Negative amount", "`INSERT INTO TRANSACTION_LOG \u2026 VALUES (9901, 1000, \u2026, -500, 'Deposit', 301)`",
             "**ORA-02290** \u2014 CHK_TRANS_AMOUNT", "Money can never move in a negative amount"],
            ["2", "Invalid type", "`\u2026 VALUES (9902, 1000, \u2026, 1000, 'Refund', 301)`",
             "**ORA-02290** \u2014 CHK_TRANS_TYPE", "Only the three supported transaction types"],
            ["3", "Negative balance", "`INSERT INTO ACCOUNT VALUES (9999, 1, -1000)`",
             "**ORA-02290** \u2014 CHK_ACCT_BALANCE", "Balances stay non-negative"],
            ["4", "Both initiator IDs", "`INSERT INTO TRANSACTION_INITIATOR VALUES (999, 102, 203)`",
             "**ORA-02290** \u2014 CHK_INIT_XOR", "The union type is an exclusive OR"],
            ["5", "Disjointness (bonus)", "`INSERT INTO SAVINGS_ACCOUNT VALUES (1001, 6.50)`",
             "**ORA-20001** \u2014 trigger", "Account 1001 is already a checking account"],
            ["6", "Neither initiator ID (bonus)", "`INSERT INTO TRANSACTION_INITIATOR VALUES (998, NULL, NULL)`",
             "**ORA-02290** \u2014 CHK_INIT_XOR", "An initiator must be someone"],
        ],
        widths=[0.3, 1.2, 2.35, 1.35, 1.3],
        size=7.5,
        caption="Table 6.5 \u2014 Constraint tests and the errors they must raise.",
    )
    para(doc, "The expected message for Test 1, as Oracle renders it, is:")
    code_block(doc, """ORA-02290: check constraint (YOUR_SCHEMA.CHK_TRANS_AMOUNT) violated""")
    para(doc, "The schema name in the message is whatever FreeSQL assigned, which is why the scripts never "
              "hard-code it. Because these statements fail, no row is ever committed by this file \u2014 it is "
              "safe to run at any time, and running it does not change the row counts in Table 6.4.")


def build_section_7(doc):
    doc.add_heading("7. Analytical Queries", level=1)
    para(doc,
         "Six queries exercise the SQL features required by the brief. All of them run against the state "
         "left by `data.sql` \u2014 that is, **after** the two deletes \u2014 and each returns at least one row. "
         "The outputs shown are the values produced by replaying the same data and predicates locally; "
         "running `sql/queries.sql` on FreeSQL produces the same rows.")

    # ---------------- Query A ----------------
    doc.add_heading("7.1 Query A \u2014 Owners and branch for Islamabad (join of 4 tables)", level=2)
    para(doc, "**Requirement:** list every account held at an Islamabad branch together with its owners and "
              "ownership type, joining at least three tables.")
    code_block(doc, """SELECT b.BranchName, b.City, a.AccountNo, a.Balance,
       p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       ao.OwnershipType
FROM   BRANCH b
JOIN   ACCOUNT a        ON a.BranchID   = b.BranchID
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
WHERE  b.City = 'Islamabad'
ORDER BY a.AccountNo, ao.OwnershipType DESC, p.PersonID;""")
    data_table(
        doc,
        ["BranchName", "City", "AccountNo", "Balance", "PersonID", "OwnerName", "OwnershipType"],
        [
            ["Islamabad Blue Area Branch", "Islamabad", "1000", "250,000.00", "1", "Ahmed Khan", "Primary"],
            ["Islamabad Blue Area Branch", "Islamabad", "1000", "250,000.00", "5", "Omar Farooq", "Joint"],
            ["Islamabad Blue Area Branch", "Islamabad", "1001", "180,000.00", "1", "Ahmed Khan", "Primary"],
            ["Islamabad Blue Area Branch", "Islamabad", "1006", "320,000.00", "14", "Sana Iqbal", "Primary"],
            ["Islamabad Blue Area Branch", "Islamabad", "1007", "75,000.00", "15", "Usman Sheikh", "Primary"],
            ["Islamabad Blue Area Branch", "Islamabad", "1012", "130,000.00", "22", "Imran Shah", "Primary"],
        ],
        widths=[1.12, 0.62, 0.78, 0.75, 0.6, 1.0, 1.05],
        size=7.6,
        caption="Table 7.1 \u2014 Query A output (6 rows).",
    )
    para(doc, "The join walks branch \u2192 account \u2192 ownership \u2192 person, so it reports one row per "
              "*ownership*, which is why account 1000 appears twice: once for its primary owner and once for "
              "its joint owner. `OwnershipType DESC` sorts `Primary` before `Joint`, which reads naturally.")

    # ---------------- Query B ----------------
    doc.add_heading("7.2 Query B \u2014 Total balance per city (GROUP BY)", level=2)
    para(doc, "**Requirement:** aggregate the balances of all accounts by the city of their branch.")
    code_block(doc, """SELECT b.City,
       COUNT(a.AccountNo) AS AccountCount,
       SUM(a.Balance)     AS TotalBalance
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.City
ORDER BY TotalBalance DESC;""")
    data_table(
        doc,
        ["City", "AccountCount", "TotalBalance"],
        [["Islamabad", "5", "955,000.00"],
         ["Lahore", "5", "590,000.00"],
         ["Karachi", "3", "180,000.00"]],
        widths=[2.2, 1.6, 1.9],
        size=8.4,
        caption="Table 7.2 \u2014 Query B output (3 rows).",
    )
    para(doc, "Islamabad totals 955,000 across its five accounts; Lahore holds another five accounts worth "
              "590,000. Karachi shows only three accounts worth 180,000 \u2014 account 1005 (120,000) was "
              "removed by the cascade demonstration, so this query is also a visible confirmation that the "
              "delete worked.")

    # ---------------- Query C ----------------
    doc.add_heading("7.3 Query C \u2014 Owners above the average balance (subquery)", level=2)
    para(doc, "**Requirement:** list the owners whose account balance exceeds the average balance of all "
              "accounts, using a subquery rather than a hard-coded figure.")
    code_block(doc, """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       a.AccountNo, a.Balance,
       ROUND((SELECT AVG(Balance) FROM ACCOUNT), 2) AS AvgBalance
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
JOIN   ACCOUNT a        ON a.AccountNo = ao.AccountNo
WHERE  a.Balance > (SELECT AVG(Balance) FROM ACCOUNT)
ORDER BY a.Balance DESC, a.AccountNo, p.PersonID;""")
    data_table(
        doc,
        ["PersonID", "OwnerName", "AccountNo", "Balance", "AvgBalance"],
        [
            ["14", "Sana Iqbal", "1006", "320,000.00", "132,692.31"],
            ["1", "Ahmed Khan", "1000", "250,000.00", "132,692.31"],
            ["5", "Omar Farooq", "1000", "250,000.00", "132,692.31"],
            ["17", "Arjun Mehta", "1009", "220,000.00", "132,692.31"],
            ["1", "Ahmed Khan", "1001", "180,000.00", "132,692.31"],
            ["16", "Maria Santos", "1008", "150,000.00", "132,692.31"],
            ["27", "Emma Brown", "1008", "150,000.00", "132,692.31"],
        ],
        widths=[1.0, 1.9, 1.1, 1.3, 1.2],
        size=8.4,
        caption="Table 7.3 \u2014 Query C output (7 rows).",
    )
    para(doc, "The thirteen surviving accounts hold 1,725,000 in total, so the average is 132,692.31. Seven "
              "ownership rows clear that bar, led by account 1006 (320,000). Because the average is computed "
              "after the deletes, it reflects the current state of the bank, not the original seed. The scalar "
              "subquery is evaluated once and reused, so the `AvgBalance` column repeats it for transparency.")

    # ---------------- Query D ----------------
    doc.add_heading("7.4 Query D \u2014 Owners of both savings and checking accounts (INTERSECT)", level=2)
    para(doc, "**Requirement:** find the persons who own at least one savings account **and** at least one "
              "checking account.")
    code_block(doc, """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
INTERSECT
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao    ON ao.PersonID  = p.PersonID
JOIN   CHECKING_ACCOUNT ca ON ca.AccountNo = ao.AccountNo
ORDER BY 1;""")
    data_table(
        doc,
        ["PersonID", "OwnerName"],
        [["1", "Ahmed Khan"], ["3", "Bilal Siddiqui"], ["14", "Sana Iqbal"]],
        widths=[1.6, 3.0],
        size=8.4,
        caption="Table 7.4 \u2014 Query D output (3 rows).",
    )
    para(doc, "Ahmed Khan owns savings 1000 and checking 1001; Bilal Siddiqui owns savings 1002 and checking "
              "1003; Sana Iqbal owns savings 1006 and is a joint holder on checking 1013. `INTERSECT` removes "
              "duplicates implicitly, so each person appears once even if they own several accounts of the "
              "same kind. `ORDER BY 1` is used because Oracle does not allow an `ORDER BY` on a column alias "
              "in a set operation.")

    # ---------------- Query E ----------------
    doc.add_heading("7.5 Query E \u2014 Owners with no transactions (MINUS)", level=2)
    para(doc, "**Requirement:** list the account owners who have **no** transaction on any account they own.")
    code_block(doc, """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
MINUS
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   TRANSACTION_LOG tl ON tl.AccountNo = ao.AccountNo
ORDER BY 1;""")
    data_table(
        doc,
        ["PersonID", "OwnerName"],
        [["6", "Zainab Raza"], ["18", "Hina Baig"], ["29", "Mehwish Akhtar"]],
        widths=[1.6, 3.0],
        size=8.4,
        caption="Table 7.5 \u2014 Query E output (3 rows).",
    )
    para(doc, "Zainab Raza owns account 1004 and Hina Baig and Mehwish Akhtar jointly own 1010 \u2014 both "
              "accounts were deliberately left without transactions. `MINUS` returns rows from the first "
              "query that do not appear in the second, and \u2014 unlike `NOT IN` \u2014 it treats `NULL`s "
              "consistently and removes duplicates. Note that the persons whose account was cascade-deleted "
              "(7 and 10) do **not** appear here, because they no longer own any account at all.")

    # ---------------- Query F ----------------
    doc.add_heading("7.6 Query F \u2014 Customers and employees with a role label (UNION)", level=2)
    para(doc, "**Requirement:** produce one list of all customers and all employees, each row labelled with "
              "its role.")
    code_block(doc, """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName,
       'Customer' AS RoleLabel
FROM   CUSTOMER c JOIN PERSON p ON p.PersonID = c.PersonID
UNION
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName,
       'Employee' AS RoleLabel
FROM   EMPLOYEE e JOIN PERSON p ON p.PersonID = e.PersonID
ORDER BY 1, 3;""")
    data_table(
        doc,
        ["PersonID", "FullName", "RoleLabel"],
        [
            ["1", "Ahmed Khan", "Customer"], ["1", "Ahmed Khan", "Employee"],
            ["2", "Fatima Zahra", "Customer"], ["3", "Bilal Siddiqui", "Customer"],
            ["4", "Ayesha Malik", "Customer"], ["5", "Omar Farooq", "Customer"],
            ["6", "Zainab Raza", "Customer"], ["7", "Hamza Tariq", "Customer"],
            ["8", "Elena Rostova", "Employee"], ["9", "Marcus Chen", "Employee"],
            ["14", "Sana Iqbal", "Customer"], ["15", "Usman Sheikh", "Customer"],
            ["16", "Maria Santos", "Customer"], ["17", "Arjun Mehta", "Customer"],
            ["18", "Hina Baig", "Customer"], ["19", "Tariq Mahmood", "Employee"],
            ["20", "Chen Wei", "Employee"], ["21", "Sarah O'Connor", "Customer"],
            ["22", "Imran Shah", "Customer"], ["23", "Nida Aslam", "Customer"],
            ["24", "David Kim", "Employee"], ["25", "Rabia Hussain", "Customer"],
            ["26", "Kashif Ali", "Employee"], ["28", "Sohail Ahmed", "Employee"],
        ],
        widths=[1.2, 2.4, 1.9],
        size=8.0,
        caption="Table 7.6 \u2014 Query F output (24 rows).",
    )
    para(doc, "`UNION` (not `UNION ALL`) is essential here: the two branches of the query are distinct "
              "because of the `RoleLabel` literal, so a person in both roles correctly yields **two** rows. "
              "Ahmed Khan appearing twice is the visible proof of the overlapping specialisation from "
              "Section 3.1. Persons 10\u201313, 27, 29 and 30 do not appear because they hold neither role.")

    doc.add_heading("7.7 Query Summary", level=2)
    data_table(
        doc,
        ["Query", "Feature demonstrated", "Tables used", "Rows"],
        [
            ["A", "INNER JOIN across 4 tables, filtering, multi-key ORDER BY", "BRANCH, ACCOUNT, ACCOUNT_OWNER, PERSON", "6"],
            ["B", "Aggregate functions with GROUP BY", "BRANCH, ACCOUNT", "3"],
            ["C", "Scalar subquery in WHERE and in SELECT", "PERSON, ACCOUNT_OWNER, ACCOUNT", "7"],
            ["D", "INTERSECT", "PERSON, ACCOUNT_OWNER, SAVINGS_ACCOUNT, CHECKING_ACCOUNT", "3"],
            ["E", "MINUS", "PERSON, ACCOUNT_OWNER, TRANSACTION_LOG", "3"],
            ["F", "UNION with a literal label column", "CUSTOMER, EMPLOYEE, PERSON", "24"],
        ],
        widths=[0.55, 2.75, 2.5, 0.55],
        size=8.2,
        caption="Table 7.7 \u2014 What each query proves.",
    )
