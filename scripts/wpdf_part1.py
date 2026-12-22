"""Sections 1-6 of the Project Walkthrough PDF."""
import os

from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, Spacer

from wpdf_helpers import (
    B, BQ, CODE, H2, H3, IMG, NOTE, P, QA, S, SECTION, TBL, esc,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def story():
    out = []

    # ------------------------------------------------------------------ 1
    out += SECTION('1. Project Summary')
    out += [
        P('This project is a banking database system built twice over the same domain: once as a '
          'classic relational database in Oracle (SQL), and once as a document database in MongoDB. '
          'A single React web application serves both editions, and a switch in the header chooses '
          'which one you are looking at. The Oracle edition is a read-only analytics console with a '
          'live SQL playground; the MongoDB edition is a working, login-protected banking app with '
          'customers, tellers, managers and an administrator.'),
        P('Nothing in the browser ever talks to a database directly. The React app calls an Express '
          'API, and only the API holds database connections - to an Oracle connection pool and to a '
          'MongoDB client - runs the queries and returns JSON. That single rule explains most of the '
          'architecture described in this document.'),
    ]
    out += NOTE(
        'At a glance',
        'Oracle edition: 12 normalised tables (BCNF), constraints, triggers, 6 analytical queries, '
        'SQL Playground. MongoDB edition: 11 validated collections, JWT login, 4 role workspaces, '
        'money operations. Frontend: React + Vite on port 5173. Backend: Express on port 5000. '
        'Databases: Oracle XE (or FreeSQL) and MongoDB 8.0.')
    out += [H2('What this document covers')]
    for text in [
        'How the pieces fit together (architecture, data flow).',
        'What each database contains and why it was designed that way.',
        'How a JSON document is built, stored and returned.',
        'How a connection string and a connection are built.',
        'Step-by-step setup on Windows, including MongoDB from zero in cmd.exe.',
        'A live demo script for adding a collection and documents in MongoDB.',
        'A question bank (50 questions with answers) and a command cheat sheet.',
    ]:
        out.append(B(text))

    # ------------------------------------------------------------------ 2
    out += SECTION('2. Architecture Overview')
    out += [
        P('There are four moving parts: the browser UI, the Vite dev server, the Express API and the '
          'two databases. The diagram below shows who talks to whom.'),
    ]
    out += CODE(r"""
+------------------------------+        +-----------------------------+
|  React UI (frontend/)        |  HTTP  |  Express API (backend/)     |
|                              | -----> |                             |
|  Oracle console  ------------| /api/* |  app.js  : Oracle routes    |
|    (read-only views,         |        |            + /api/sql/run   |
|     SQL Playground)          |        |                             |
|                              |        |  mongo/routes/*  : banking  |
|  MongoDB banking app --------| /api/  |            app under        |
|    (login, 4 role workspaces)|  mongo |            /api/mongo       |
+------------------------------+        +--------------+--------------+
        ^                                             |
        |  Vite dev server proxies /api                 |  driver connections
        |  to http://localhost:5000                     |
        |  (frontend/vite.config.js)                    v
        |                             +-----------------------------+
        |                             |  Oracle XE / FreeSQL        |
        |                             |  (SQL tables, views)        |
        |                             +-----------------------------+
        |                             +-----------------------------+
        |                             |  MongoDB 8.0                |
        |                             |  (pakbank documents)        |
        |                             +-----------------------------+
""")
    out += [H2('Key points')]
    for text in [
        'The browser only knows HTTP. It never opens a database connection.',
        'Vite (port 5173) proxies every request whose path starts with /api to the Express server on '
        'port 5000, so the frontend code can simply call /api/accounts or /api/mongo/auth/login '
        '(frontend/vite.config.js).',
        'backend/app.js mounts the Oracle routes directly under /api/... and the banking app under '
        "/api/mongo (app.use('/api/mongo', mongoRoutes)).",
        'backend/server.js starts the API even if one database is down: it tries Oracle, then '
        'MongoDB, and exits only if neither is available.',
        'Each Oracle request borrows a connection from a pool (backend/db.js). MongoDB requests reuse '
        'one shared MongoClient (backend/mongo/db.js).',
        'CORS is restricted to CORS_ORIGIN (http://localhost:5173) with credentials enabled, because '
        'the banking app sends a login cookie.',
    ]:
        out.append(B(text))
    out += TBL(
        ['Process', 'Port', 'Started by'],
        [
            ['React dev server (Vite)', '5173', ('code', 'cd frontend && npm run dev')],
            ['Express API', '5000', ('code', 'cd backend && npm start')],
            ['MongoDB server', '27017', ('code', 'mongod --dbpath ... --port 27017')],
            ['Oracle listener / database', '1521', 'Oracle XE Windows services'],
        ],
        widths=[62 * mm, 18 * mm, 94 * mm],
    )

    # ------------------------------------------------------------------ 3
    out += SECTION('3. Tech Stack and Repository Map')
    out += [H2('3.1 Stack')]
    out += TBL(
        ['Layer', 'Technology', 'Where'],
        [
            ['UI', 'React 18.3, React Router 7, Tailwind CSS 3.4, Radix UI, Recharts, Axios, Lucide icons',
             ('code', 'frontend/')],
            ['Build tool', 'Vite 6 (dev server + /api proxy)', ('code', 'frontend/vite.config.js')],
            ['API', 'Express 4.21, cors, cookie-parser, dotenv', ('code', 'backend/')],
            ['Oracle driver', 'node-oracledb 6.x, Thin mode (no Instant Client needed)', ('code', 'backend/db.js')],
            ['MongoDB driver', 'mongodb (Node driver) 8.x', ('code', 'backend/mongo/db.js')],
            ['Auth', 'jsonwebtoken, bcryptjs', ('code', 'backend/mongo/auth.js')],
            ['Oracle database', 'Oracle XE 21c (local, PDB XEPDB1) or Oracle FreeSQL', ('code', 'sql/')],
            ['MongoDB database', 'MongoDB 8.0 (local)', ('code', 'backend/mongo/')],
        ],
        widths=[24 * mm, 100 * mm, 50 * mm],
    )
    out += [H2('3.2 Folder map')]
    out += TBL(
        ['Path', 'Contents'],
        [
            ['sql/', 'Oracle edition: schema.sql (cleanup, sequences, 12 tables, constraints, triggers), '
                      'data.sql, queries.sql (A-F), sample_queries.sql (37 playground examples), '
                      'constraint_tests.sql (deliberate failures).'],
            ['backend/app.js, server.js, db.js', 'Oracle routes, SQL playground, startup and the Oracle pool.'],
            ['backend/mongo/', 'MongoDB edition: setup.js (validators + indexes), seedData.js (generator), '
                               'seed.js, services.js (banking logic), auth.js (JWT + bcrypt), routes/ '
                               '(auth, customer, manager, teller, admin).'],
            ['backend/tests/mongo.test.js', '11 integration tests (auth, roles, transfers, validators...).'],
            ['frontend/src/App.jsx + views/', 'Oracle console: Overview, Branches, Accounts, Transactions, '
                                            'Customers, Loans, Database explorer, SQL Playground.'],
            ['frontend/src/mongo/', 'Banking app: login page, AuthContext, role pages, API client.'],
            ['frontend/src/components/', 'Reusable UI pieces (tables, dialogs, badges, pagination...).'],
            ['diagrams/, report/, scripts/', 'EER diagram, Word report, and helper generators (SQLite '
                                            'validation, diagram, report, this PDF).'],
            ['README.md, CREDENTIALS.md', 'Project overview and all 23 demo logins.'],
        ],
        widths=[52 * mm, 122 * mm],
    )

    # ------------------------------------------------------------------ 4
    out += SECTION('4. The Oracle Edition (SQL)')
    out += [
        P('The Oracle edition models a bank in a fully normalised relational schema. It is the '
          '"database design" half of the project: every rule the bank needs is expressed as a key, a '
          'constraint, a trigger or a foreign key, and the UI only reads it (plus the playground).'),
        H2('4.1 The 12 tables'),
    ]
    tables = [
        ['PERSON', 'Supertype for everyone', 'Shared identity: name, date of birth'],
        ['CUSTOMER', 'Subtype of PERSON', 'PersonID and Email are UNIQUE; a person may also be an employee'],
        ['CUSTOMER_PHONE', 'Multivalued attribute', 'PK (CustomerID, PhoneNumber); phone type CHECK'],
        ['EMPLOYEE', 'Subtype of PERSON', 'Salary > 0; BranchID added later by ALTER TABLE'],
        ['BRANCH', 'Bank branch', 'Composite address; ManagerID is UNIQUE (1:1 manages)'],
        ['ACCOUNT', 'Account supertype', 'Balance >= 0; every account belongs to a branch'],
        ['SAVINGS_ACCOUNT', 'Disjoint subtype', 'InterestRate >= 0'],
        ['CHECKING_ACCOUNT', 'Disjoint subtype', 'OverdraftLimit >= 0'],
        ['ACCOUNT_OWNER', 'M:N between ACCOUNT and PERSON', 'PK (AccountNo, PersonID); Primary/Joint'],
        ['TRANSACTION_INITIATOR', 'Union type', 'Exactly one of CustomerID / EmployeeID (XOR CHECK)'],
        ['TRANSACTION_LOG', 'Ledger of money movements', 'Amount > 0; type Deposit/Withdrawal/Transfer'],
        ['LOAN', 'Loan per branch and borrower', 'Amount > 0; rate >= 0'],
    ]
    out += TBL(['#', 'Table', 'Purpose', 'Key idea'], [[str(i + 1)] + t for i, t in enumerate(tables)],
               widths=[8 * mm, 38 * mm, 48 * mm, 80 * mm])
    img_path = os.path.join(ROOT, 'diagrams', 'chen_model.png')
    if os.path.exists(img_path):
        out += IMG(img_path, max_width=150 * mm,
                   caption='Chen-notation EER diagram of the Oracle schema (diagrams/chen_model.png).')

    out += [H3('Modelling patterns used')]
    for text in [
        'Supertype / subtype: PERSON holds shared attributes; CUSTOMER and EMPLOYEE reference it. The '
        'subtypes are OVERLAPPING - person 1 is both a customer and an employee, which Query F shows.',
        'Disjoint subtypes: an ACCOUNT is either savings or checking, never both. Two triggers enforce '
        'this because SQL alone cannot express it.',
        'Multivalued attribute: a customer has many phones, so CUSTOMER_PHONE stores one row per phone.',
        'M:N relationship: ACCOUNT_OWNER links accounts and people, with an OwnershipType attribute.',
        'Union type: a transaction is initiated by a customer OR an employee - TRANSACTION_INITIATOR '
        'has both optional FKs and a CHECK that exactly one is filled.',
        'Circular dependency: BRANCH references EMPLOYEE (manager) and EMPLOYEE references BRANCH. '
        'EMPLOYEE is created first, BRANCH next, then ALTER TABLE adds Employee.BranchID.',
    ]:
        out.append(B(text))

    out += [H2('4.2 Constraints, triggers and sequences')]
    out += TBL(
        ['Object', 'Table', 'What it enforces', 'Error if violated'],
        [
            ['PRIMARY KEY (12)', 'every table', 'Each row is identifiable and not duplicated', 'ORA-00001'],
            ['FOREIGN KEY (many)', 'child tables', 'A child row must reference an existing parent', 'ORA-02291'],
            ['uq_customer_email', 'CUSTOMER', 'No two customers share an email', 'ORA-00001'],
            ['uq_branch_manager', 'BRANCH', 'One branch per manager (1:1)', 'ORA-00001'],
            ['chk_acct_balance', 'ACCOUNT', 'Balance >= 0', 'ORA-02290'],
            ['chk_trans_amount', 'TRANSACTION_LOG', 'Amount > 0', 'ORA-02290'],
            ['chk_trans_type', 'TRANSACTION_LOG', 'Only Deposit/Withdrawal/Transfer', 'ORA-02290'],
            ['chk_init_xor', 'TRANSACTION_INITIATOR', 'Customer XOR Employee is filled', 'ORA-02290'],
            ['chk_phone_type', 'CUSTOMER_PHONE', 'Only Mobile/Home/Work', 'ORA-02290'],
            ['chk_employee_salary', 'EMPLOYEE', 'Salary > 0', 'ORA-02290'],
            ['chk_savings_rate', 'SAVINGS_ACCOUNT', 'InterestRate >= 0', 'ORA-02290'],
            ['chk_checking_overdraft', 'CHECKING_ACCOUNT', 'OverdraftLimit >= 0', 'ORA-02290'],
            ['chk_loan_amount / rate', 'LOAN', 'Amount > 0, rate >= 0', 'ORA-02290'],
            ['trg_savings_disjoint', 'SAVINGS_ACCOUNT', 'Account is not already checking', 'ORA-20001'],
            ['trg_checking_disjoint', 'CHECKING_ACCOUNT', 'Account is not already savings', 'ORA-20002'],
        ],
        widths=[40 * mm, 36 * mm, 58 * mm, 24 * mm],
    )
    out += [P('Sequences generate primary keys: seq_person (from 1), seq_account (from 1000) and '
              'seq_trans (from 5000), all NOCACHE NOCYCLE. sql/constraint_tests.sql deliberately '
              'violates four rules - a negative balance, a zero amount, a bad transaction type and an '
              'initiator with both IDs filled - and expects ORA-02290 each time. That is how the '
              'constraints are proven to work.')]

    out += [H2('4.3 The six analytical queries (A-F)')]
    out += [P('sql/queries.sql contains one query per SQL feature. After the deletes in data.sql they '
              'return 6, 3, 7, 3, 3 and 24 rows respectively.')]

    queries = [
        ('Query A - 4-table JOIN: owners and branch details for Islamabad',
         'Demonstrates a join across BRANCH, ACCOUNT, ACCOUNT_OWNER and PERSON, plus a filter and a sort.',
         """SELECT b.BranchName, b.City, a.AccountNo, a.Balance,
       p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       ao.OwnershipType
FROM   BRANCH b
JOIN   ACCOUNT a        ON a.BranchID  = b.BranchID
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
WHERE  b.City = 'Islamabad'
ORDER BY a.AccountNo, ao.OwnershipType DESC, p.PersonID;""",
         ['Each JOIN adds one table; the ON clause says how rows match.',
          'Only accounts whose branch city is Islamabad are kept.',
          'One row per (account, owner) pair - an account with two owners appears twice.'],
         '6 rows'),
        ('Query B - JOIN + GROUP BY: total balance per city',
         'Aggregation: count accounts and sum their balances for each city.',
         """SELECT b.City,
       COUNT(a.AccountNo) AS AccountCount,
       SUM(a.Balance)     AS TotalBalance
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.City
ORDER BY TotalBalance DESC;""",
         ['GROUP BY collapses all rows of a city into one result row.',
          'COUNT and SUM compute per group; ORDER BY sorts by the aggregate.'],
         '3 rows (one per city)'),
        ('Query C - correlated idea with a subquery: owners above the average balance',
         'Compares each account with the average balance of all accounts.',
         """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       a.AccountNo, a.Balance,
       ROUND((SELECT AVG(Balance) FROM ACCOUNT), 2) AS AvgBalance
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID  = p.PersonID
JOIN   ACCOUNT a        ON a.AccountNo  = ao.AccountNo
WHERE  a.Balance > (SELECT AVG(Balance) FROM ACCOUNT)
ORDER BY a.Balance DESC, a.AccountNo, p.PersonID;""",
         ['The scalar subquery (SELECT AVG(Balance) FROM ACCOUNT) returns one number.',
          'It is used twice: once as a displayed column, once in WHERE.',
          'Only accounts richer than the average survive the filter.'],
         '7 rows'),
        ('Query D - INTERSECT: people holding BOTH savings and checking',
         'Set operation: rows that appear in both result sets.',
         """SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
INTERSECT
SELECT p.PersonID AS PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao    ON ao.PersonID  = p.PersonID
JOIN   CHECKING_ACCOUNT ca ON ca.AccountNo = ao.AccountNo
ORDER BY 1;""",
         ['The first SELECT lists owners of savings accounts; the second lists owners of checking accounts.',
          'INTERSECT keeps only people present in both lists, and removes duplicates.'],
         '3 rows'),
        ('Query E - MINUS: owners with no transactions on any account',
         'Set difference: everybody who owns an account, minus everybody who has a transaction.',
         """SELECT p.PersonID AS PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
MINUS
SELECT p.PersonID AS PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   TRANSACTION_LOG tl ON tl.AccountNo = ao.AccountNo
ORDER BY 1;""",
         ['MINUS removes from the first result any row that also appears in the second.',
          'The result is "account owners who never appear as a transaction account owner".'],
         '3 rows'),
        ('Query F - UNION: all customers and employees with a role label',
         'Combines two differently-sourced lists into one, labelling each row.',
         """SELECT p.PersonID AS PersonID, p.FirstName || ' ' || p.LastName AS FullName,
       'Customer' AS RoleLabel
FROM   CUSTOMER c
JOIN   PERSON p ON p.PersonID = c.PersonID
UNION
SELECT p.PersonID AS PersonID, p.FirstName || ' ' || p.LastName AS FullName,
       'Employee' AS RoleLabel
FROM   EMPLOYEE e
JOIN   PERSON p ON p.PersonID = e.PersonID
ORDER BY 1, 3;""",
         ['UNION merges both lists and removes exact duplicates (UNION ALL would keep them).',
          'Because the subtype is overlapping, person 1 appears twice with different labels.'],
         '24 rows'),
    ]
    for title, intro, sql, bullets, result in queries:
        out += [H3(title), P(intro)]
        out += CODE(sql)
        for b in bullets:
            out.append(BQ(b))
        out.append(P(f'Result after data.sql: {result}.', style='Body'))

    out += [H2('4.4 The SQL Playground')]
    out += [
        P('The playground is the only place where the Oracle console lets you send your own SQL. '
          'The browser sends POST /api/sql/run with a JSON body {"sql": "..."} to the Express API, '
          'which validates it and executes it on the Oracle connection.'),
        P('Only one statement at a time, and only four kinds are allowed: SELECT, WITH, CREATE VIEW '
          '(or CREATE OR REPLACE VIEW) and DROP VIEW. Everything else - INSERT, UPDATE, DELETE, '
          'ALTER, DROP TABLE, PL/SQL blocks - is rejected with HTTP 400 before reaching the database. '
          'The check is in backend/app.js: it inspects the first keyword and also rejects dangerous '
          'keywords anywhere in the text.'),
    ]
    out += CODE("""// backend/app.js (simplified)
if (!isSelect && !isCreateView && !isDropView) -> 400 "Only SELECT, WITH, CREATE VIEW and DROP VIEW..."
if (/\\b(INSERT|UPDATE|DELETE|MERGE|TRUNCATE|ALTER|GRANT|REVOKE|EXECUTE|BEGIN|DECLARE)\\b/i)
    -> 400 "Only read-only SQL is allowed in the playground."
const result = await connection.execute(cleaned, [], { maxRows: 500 });""")
    for text in [
        'Successful SELECTs come back as {kind: "rows", columns, rows, rowCount, truncated} - '
        'at most 500 rows (maxRows: 500), and truncated tells the UI the limit was hit.',
        'CREATE VIEW / DROP VIEW come back as {kind: "command", message}. Oracle DDL auto-commits, so '
        'created views persist and appear in the Database explorer (which reads USER_TABLES and USER_VIEWS).',
        'Oracle errors come back as HTTP 400 with {error, oraCode: "ORA-00942", message}, and the UI '
        'shows the code and message under the editor.',
        'frontend/src/oracle/sampleQueries.js ships 37 ready examples in 8 categories, including '
        'CREATE VIEW: branch balances -> query it -> DROP VIEW: branch balances.',
    ]:
        out.append(B(text))

    # ------------------------------------------------------------------ 5
    out += SECTION('5. The MongoDB Edition')
    out += [
        P('The MongoDB edition stores the same bank domain as JSON-like documents. It is the '
          '"application" half: users log in, and customers, tellers, managers and the administrator '
          'perform real operations against the data.'),
        H2('5.1 The 11 collections'),
    ]
    out += TBL(
        ['Collection', 'Stores', 'Key fields'],
        [
            ['people', 'Everyone (shared identity)', 'personId, firstName, lastName, dob, cnic'],
            ['branches', 'Bank branches', 'branchId, branchCode, name, address{}, managerEmployeeId'],
            ['employees', 'Staff', 'employeeNo, personId, branchId, role, salary'],
            ['customers', 'Customers', 'customerNo, personId, email, phones[], kycStatus'],
            ['accounts', 'Accounts', 'accountNo, branchId, type, balance, status, owners[]'],
            ['transactions', 'Ledger entries', 'transactionNo, accountNo, date, amount, type, initiator{}'],
            ['loans', 'Loans', 'loanNo, personId, principal, outstanding, status, payments[]'],
            ['users', 'Login accounts', 'email, passwordHash, role, personId, branchId'],
            ['beneficiaries', 'Saved payees', 'customerNo, name, bankName, accountNo'],
            ['notifications', 'In-app messages', 'userId, title, body, read, createdAt'],
            ['auditLogs', 'Security trail', 'actorEmail, actorRole, action, entity, createdAt'],
        ],
        widths=[28 * mm, 58 * mm, 88 * mm],
    )
    out += [P('(A small counters collection also stores the next business number for accounts and '
              'transactions.)')]

    out += [H2('5.2 Real documents (from the seeded database)')]
    out += [P('accounts - the owners array is EMBEDDED inside the account; each owner only references '
              'the person by personId:')]
    out += CODE("""{
  _id: ObjectId('6b2aac3b42829498ab514227'),
  accountNo: 1000, branchId: 1, type: 'savings', balance: 156000,
  status: 'active',
  owners: [
    { personId: 1, ownershipType: 'Primary', since: ISODate('2019-01-03T10:00:00Z') },
    { personId: 4, ownershipType: 'Joint',   since: ISODate('2020-01-17T10:00:00Z') }
  ],
  openedAt: ISODate('2019-01-04T10:00:00Z'), closedAt: null, interestRate: 6.5
}""")
    out += [P('transactions - the initiator is an embedded object (kind, id, name), and accountNo is a '
              'reference to the account:')]
    out += CODE("""{
  _id: ObjectId('...'), transactionNo: 5000, accountNo: 1000, branchId: 1,
  date: ISODate('2026-01-29T16:47:00Z'), amount: 28500, type: 'Deposit',
  initiator: { kind: 'customer', id: 115, name: 'Nida Aslam' },
  status: 'posted', channel: 'Teller', balanceAfter: 64500,
  transferGroupId: null, note: null
}""")
    out += [P('users - the password is never stored in plain text; only a bcrypt hash:')]
    out += CODE("""{
  _id: ObjectId('...'), email: 'admin@pakbank.local', role: 'admin', personId: 36,
  passwordHash: '$2b$10$<bcrypt hash - 60 chars>', branchId: null,
  customerNo: null, employeeNo: null, active: true,
  createdAt: ISODate('2026-12-22T16:58:35Z'), lastLoginAt: ISODate('2026-12-22T19:21:30Z')
}""")
    out += [P('loans - payments is an embedded array of objects (one document can hold the whole loan history):')]
    out += CODE("""{
  _id: ObjectId('...'), loanNo: 7001, branchId: 1, personId: 1, customerNo: 101,
  principal: 1087000, outstanding: 1087000, interestRate: 9, termMonths: 24,
  status: 'pending', purpose: 'Medical expenses',
  appliedAt: ISODate('2026-01-08T10:00:00Z'), approvedAt: null, approvedBy: null,
  remarks: null, payments: []
}""")

    out += [H2('5.3 Validators, indexes and $expr rules instead of foreign keys')]
    out += TBL(
        ['Relational idea', 'MongoDB equivalent', 'In this project'],
        [
            ['Data types / NOT NULL', '$jsonSchema validator', ('code', 'backend/mongo/setup.js (VALIDATORS)')],
            ['CHECK constraint', '$jsonSchema enum/minimum/pattern', ('code', "balance: { minimum: 0 }")],
            ['UNIQUE constraint', 'unique index', ('code', "users.createIndex({ email: 1 }, { unique: true })")],
            ['Disjoint subtypes', '$expr rule (validator)', ('code', 'accounts: savings XOR checking')],
            ['FOREIGN KEY', 'Application check (no DB enforcement)', ('code', 'owners.personId checked by routes')],
            ['Trigger', 'Application logic + atomic updates', ('code', 'backend/mongo/services.js')],
        ],
        widths=[36 * mm, 68 * mm, 70 * mm],
    )
    out += [P('A validator is a rule the server applies on every write. For accounts it is a combination '
              'of a schema and an $expr: a savings account must have a numeric interestRate and no '
              'overdraftLimit; a checking account the opposite. Invalid documents are rejected by the '
              'database itself with "Document failed validation".')]
    out += CODE("""// backend/mongo/setup.js - part of the accounts validator
{ $jsonSchema: { bsonType: 'object',
    required: ['accountNo', 'branchId', 'type', 'balance', 'status', 'owners', 'openedAt'],
    properties: { type: { enum: ['savings', 'checking'] },
                  balance: { bsonType: ['int', 'double', 'decimal'], minimum: 0 },
                  status: { enum: ['active', 'frozen', 'closed'] } } } },
{ $expr: { $or: [
    { $and: [{ $eq: ['$type', 'savings'] },  { $isNumber: '$interestRate' },
             { $eq: [{ $type: '$overdraftLimit' }, 'missing'] }] },
    { $and: [{ $eq: ['$type', 'checking'] }, { $isNumber: '$overdraftLimit' },
             { $eq: [{ $type: '$interestRate' }, 'missing'] }] } ] } }""")

    out += [H2('5.4 Seeded data')]
    out += TBL(
        ['Collection', 'Count'],
        [['people', '36'], ['branches', '6'], ['employees', '12'], ['customers', '20'],
         ['accounts', '48'], ['transactions', '566 documented / 642 in the latest seed run'],
         ['loans', '16'], ['users', '23'], ['beneficiaries', '20'], ['notifications', '23'],
         ['auditLogs', '30']],
        widths=[60 * mm, 114 * mm],
    )
    out += [P('The generator (seedData.js) is deterministic: a seeded PRNG (mulberry32) produces the '
              'same data every run. The README was written with 566 transactions; the current seed run '
              'produced 642 because each account draws 6-20 transactions. Run npm run seed in backend/ '
              'to rebuild everything from scratch.')]

    out += [H2('5.5 Roles and workspaces')]
    out += TBL(
        ['Role', 'Workspace', 'Can do', 'Scope'],
        [
            ['customer', '/bank/customer', 'See own accounts, statements, transfer, apply/repay loans, beneficiaries, notifications, profile', 'Own accounts only'],
            ['teller', '/bank/teller', 'Deposit, withdraw, transfer, open an account', 'Own branch only'],
            ['manager', '/bank/manager', 'Branch overview, freeze accounts, loan approve/reject/disburse, staff list', 'Own branch only'],
            ['admin', '/bank/admin', 'Global overview, all users, roles, branches, employees, audit logs', 'Every branch'],
        ],
        widths=[22 * mm, 32 * mm, 82 * mm, 38 * mm],
    )

    out += [H2('5.6 Authentication and security')]
    for text in [
        'Login: POST /api/mongo/auth/login {email, password}. The server finds the user by email '
        '(users.findOne), compares the password with bcrypt.compare against passwordHash, and never '
        'returns the hash.',
        'The server signs a JWT containing the user id (sub), email, role, personId, branchId, '
        'customerNo and employeeNo, and sets it in an httpOnly cookie named pakbank_token '
        '(sameSite lax, secure only in production, 8-hour expiry).',
        'requireAuth (backend/mongo/auth.js) reads the cookie (or a Bearer token), verifies the JWT '
        'signature and puts the claims on req.user. requireRole(...roles) then checks req.user.role.',
        'Every protected router is mounted with both guards, e.g. /api/mongo/manager requires the '
        'manager role (backend/mongo/routes/index.js). Handlers additionally check branchId so a '
        'manager cannot touch another branch.',
        'Sensitive actions are written to auditLogs with actor, action, entity and timestamp.',
        'Passwords are hashed with bcrypt (cost factor 10) - see hashPassword in auth.js.',
    ]:
        out.append(B(text))

    out += [H2('5.7 One operation end to end: a customer transfer')]
    steps = [
        'The customer fills the transfer form (from account, to account, amount) and the UI calls '
        'POST /api/mongo/me/transfers with the JSON body.',
        'The /me router applies requireAuth and requireRole("customer"); the JWT cookie identifies '
        'the user.',
        'ownedAccount(db, req.user.personId, fromAccountNo) checks that the source account really belongs '
        'to this customer (owners.personId).',
        'transfer() (services.js) loads both accounts and requires status "active".',
        'The debit is a single atomic document update: findOneAndUpdate({accountNo, status: "active", '
        'balance: {$gte: amount}}, {$inc: {balance: -amount}}). MongoDB guarantees that one document '
        'update is atomic, so two simultaneous transfers cannot overdraw the account.',
        'The credit is the same update with $inc: {balance: amount} on the destination.',
        'Two ledger rows are inserted (Transfer on the source, Deposit on the destination) with a shared '
        'transferGroupId so they can be matched later.',
        'A notification is created for the destination owner.',
        'If anything fails after the debit, compensating updates put the money back (and on a replica '
        'set runMoneyOperation upgrades to a real multi-document transaction).',
        'The audit log entry is written, the route returns 201 {ok, from, to}, and the UI refreshes the '
        'balances from that response.',
    ]
    for i, step in enumerate(steps, 1):
        out.append(P(f'{i}. {step}'))
    out += CODE("""// backend/mongo/services.js - the guarded debit
const debited = await db.collection('accounts').findOneAndUpdate(
  { accountNo: from.accountNo, status: 'active', balance: { $gte: amount } },
  { $inc: { balance: -amount } },
  { returnDocument: 'after' }
);
if (!debited) throw new HttpError(400, 'Insufficient funds for this transfer.');""")

    out += [H2('5.8 Why documents here and tables there?')]
    for text in [
        'A bank app reads and writes one account at a time: owners, loan payments and transaction '
        'initiators are naturally nested, so one document round-trips the whole object without joins.',
        'The Oracle edition is about rigorous design: normalisation to BCNF, keys, disjointness and '
        'referential integrity - which relational databases express declaratively.',
        'MongoDB gives flexibility (savings vs checking fields) and horizontal scale, but it does not '
        'enforce foreign keys: this project compensates with validators, indexes and application checks.',
        'Trade-off: relational = strong integrity, complex joins; document = fast natural reads, '
        'integrity is the application\'s job.',
    ]:
        out.append(B(text))

    # ------------------------------------------------------------------ 6
    out += SECTION('6. End-to-End Request Lifecycle')
    out += [H2('6.1 Oracle read: GET /api/accounts')]
    for i, step in enumerate([
        'The user opens the Accounts view. frontend/src/views/AccountsView.jsx uses the useApi hook, '
        'which calls the API with axios.',
        'The request goes to /api/accounts on port 5173; the Vite proxy forwards it to '
        'http://localhost:5000 unchanged.',
        "Express matches app.get('/api/accounts') in backend/app.js.",
        'The handler builds one SQL statement (joins BRANCH, ACCOUNT, the two subtypes and a LISTAGG '
        'subquery for owners) and calls query(sql, binds).',
        'query() borrows a connection from the Oracle pool, executes with OUT_FORMAT_OBJECT, converts '
        'every column name to lowercase, closes the connection and returns plain JS objects.',
        'The route sends res.json(rows).',
        'Axios resolves, the hook stores the rows in state, and React renders them in the table with '
        'pagination and the account detail dialog.',
        'If Oracle is down, the error handler returns an ORA code and the UI shows the error banner '
        'instead of a crash.',
    ], 1):
        out.append(P(f'{i}. {step}'))

    out += [H2('6.2 MongoDB write + auth: POST /api/mongo/auth/login')]
    for i, step in enumerate([
        'The login page calls mongoApi.post("/auth/login", {email, password}) - axios with baseURL '
        '/api/mongo and withCredentials: true (frontend/src/mongo/api.js).',
        'The proxy forwards to Express, which mounts the auth router at /api/mongo/auth.',
        'The route normalises the email, finds the user document, rejects inactive users, and '
        'compares the password with bcrypt.',
        'It looks up the person and branch documents for a display name, signs the JWT and sets the '
        'httpOnly cookie.',
        'It returns {user: {email, role, name, branchId, ...}} - never the password hash.',
        'AuthContext stores the user in React state, and the router redirects to homeForRole(role), '
        'e.g. /bank/admin.',
        'Every later request carries the cookie automatically; RequireRole blocks pages the role may '
        'not see, and the server re-checks the role on every API call.',
    ], 1):
        out.append(P(f'{i}. {step}'))

    out += [H2('6.3 MongoDB transfer: POST /api/mongo/me/transfers')]
    out += [P('Same path as 6.2, then: route guard -> ownership check -> atomic debit -> credit -> two '
              'ledger rows -> notification -> audit log -> 201 JSON -> the page updates the balances. '
              'Section 5.7 lists all ten steps with the code.')]

    return out
