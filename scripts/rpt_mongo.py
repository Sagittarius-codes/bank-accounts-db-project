"""Appendix C - MongoDB Edition."""
from pathlib import Path
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from rpt_helpers import data_table, code_block, cap, para, bullet, numbered, page_break

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "report" / "_ui_preview"


def screenshot(doc, filename, width, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(str(SHOTS / filename), width=Inches(width))
    cap(doc, caption)


def build_appendix_c(doc):
    doc.add_heading("Appendix C \u2014 MongoDB Edition", level=1)
    para(doc,
         "The same conceptual EER model was implemented a second time on **MongoDB**, and the same React "
         "codebase now serves both data sources through a switch in the header. The relational chapter "
         "demonstrates normalisation and declarative integrity; this appendix demonstrates document "
         "modelling, schema validation inside the database, and an authenticated, role-based banking "
         "application on top of it.")

    doc.add_heading("C.1 Same Conceptual Model, Different Physical Model", level=2)
    para(doc,
         "The EER constructs do not disappear when the database changes \u2014 they are expressed "
         "differently. The mapping used in the MongoDB edition is:")
    data_table(
        doc,
        ["EER construct", "Relational implementation", "MongoDB implementation"],
        [
            ["Overlapping specialisation", "PERSON + CUSTOMER + EMPLOYEE tables",
             "One `people` collection; separate `customers` and `employees` documents each reference `personId`, so a person can have both"],
            ["Disjoint specialisation", "Subtype tables + triggers",
             "One `accounts` collection with `type: savings | checking` and a validator that requires the matching subtype field and forbids the other"],
            ["Union type", "TRANSACTION_INITIATOR with XOR CHECK",
             "`transactions.initiator: { kind: customer | employee, id, name }` with `kind` restricted to the enum"],
            ["1:1 relationship", "BRANCH.ManagerID UNIQUE",
             "`branches.managerEmployeeId` with a partial unique index"],
            ["1:M relationship", "Foreign key on the many side",
             "Parent id stored on the child document (`accounts.branchId`, `employees.branchId`) plus an index"],
            ["M:N relationship", "ACCOUNT_OWNER associative table",
             "`accounts.owners[]` embedded array of `{personId, ownershipType, since}` with a multikey index on `owners.personId`"],
            ["Multivalued attribute", "CUSTOMER_PHONE table",
             "`customers.phones[]` embedded array of `{number, type, primary}`"],
            ["Composite attribute", "Street and City columns",
             "`branches.address: { street, city, postalCode }` embedded document"],
        ],
        widths=[1.35, 2.2, 2.95],
        size=7.9,
        caption="Table C.1 \u2014 How each EER construct maps from the relational to the document model.",
    )

    doc.add_heading("C.2 Collections", level=2)
    para(doc,
         "Eleven domain collections are defined, plus a small `counters` collection that issues the next "
         "account, transaction and loan numbers atomically.")
    data_table(
        doc,
        ["Collection", "Purpose", "Key fields and indexes"],
        [
            ["people", "Identity of every human in the system (supertype).", "`personId` unique, first/last name, DOB, CNIC"],
            ["branches", "Six branches with an embedded address.", "`branchId` unique, `branchCode` unique, `managerEmployeeId` partial unique"],
            ["employees", "Staff records referencing a person and a branch.", "`employeeNo` unique, `personId` unique, index on `branchId`"],
            ["customers", "Customer profile with embedded phones and address.", "`customerNo` unique, `personId` unique, `email` unique"],
            ["accounts", "Savings/checking accounts with embedded owners.", "`accountNo` unique, indexes on `branchId`, `owners.personId`, `status`"],
            ["transactions", "Immutable ledger entries.", "`transactionNo` unique, compound `accountNo + date`, `transferGroupId`"],
            ["loans", "Loan lifecycle with embedded repayments.", "`loanNo` unique, indexes on `branchId`, `personId`, `status`"],
            ["users", "Logins with bcrypt hashes and a role.", "`email` unique, indexes on `role`, `branchId`"],
            ["beneficiaries", "Saved transfer contacts.", "Index on `customerNo`"],
            ["notifications", "Per-user messages.", "`userId + read + createdAt`"],
            ["auditLogs", "Sensitive actions with actor and entity.", "`createdAt` descending"],
            ["counters", "Business-key generators.", "`_id` is the counter name (`accountNo`, `transactionNo`, `loanNo`)"],
        ],
        widths=[1.0, 2.35, 3.15],
        size=7.8,
        caption="Table C.2 \u2014 Collections, their purpose and their indexes.",
    )

    doc.add_heading("C.3 Embedding vs Referencing", level=2)
    para(doc,
         "The guiding rule was: embed data that is always read together with its parent and is bounded in "
         "size; reference data that is shared, unbounded or queried independently.")
    data_table(
        doc,
        ["Data", "Choice", "Reason"],
        [
            ["Account owners", "Embed in `accounts.owners[]`", "Read with every account, bounded (1\u20132 owners), and the multikey index still supports \u201caccounts of a person\u201d."],
            ["Customer phones", "Embed in `customers.phones[]`", "Bounded, always displayed with the customer, edited as a whole."],
            ["Branch address", "Embed in `branches.address`", "Composite attribute with no independent identity."],
            ["Transactions", "Reference (`accountNo`)", "Unbounded growth \u2014 embedding them would eventually exceed the 16 MB document limit and make balance updates heavy."],
            ["Loans", "Separate collection, payments embedded", "Loans are queried by branch/status independently; repayments are bounded and always read with the loan."],
            ["Users", "Separate collection", "Authentication is independent of the banking entities and must stay unique per e-mail."],
        ],
        widths=[1.35, 1.9, 3.25],
        size=8.0,
        caption="Table C.3 \u2014 Embedding and referencing decisions.",
    )

    doc.add_heading("C.4 Integrity Without Triggers", level=2)
    para(doc,
         "MongoDB applies a JSON Schema validator on every insert and update. The savings/checking "
         "disjointness that required two Oracle triggers is expressed as a single `$expr` rule combined "
         "with the schema:")
    code_block(doc, """validator: {
  $and: [
    { $jsonSchema: { bsonType: 'object',
        required: ['accountNo','branchId','type','balance','status','owners','openedAt'],
        properties: {
          type:    { enum: ['savings','checking'] },
          balance: { minimum: 0 },
          status:  { enum: ['active','frozen','closed'] },
          owners:  { bsonType: 'array', minItems: 1,
                     items: { properties: {
                       ownershipType: { enum: ['Primary','Joint'] } } } }
        } } },
    { $expr: { $or: [
        { $and: [ { $eq: ['$type','savings'] },  { $isNumber: '$interestRate' },
                  { $eq: [{ $type: '$overdraftLimit' }, 'missing'] } ] },
        { $and: [ { $eq: ['$type','checking'] }, { $isNumber: '$overdraftLimit' },
                  { $eq: [{ $type: '$interestRate' }, 'missing'] } ] }
      ] } }
  ]
}""")
    para(doc,
         "Uniqueness is enforced with unique indexes, the 1:1 branch manager with a partial unique index "
         "(`partialFilterExpression: { managerEmployeeId: { $type: 'int' } }`), and referential integrity "
         "in the application services because MongoDB has no foreign keys. The integration tests assert "
         "that invalid documents are rejected by the validator.")

    doc.add_heading("C.5 Role Matrix", level=2)
    data_table(
        doc,
        ["Capability", "Administrator", "Branch manager", "Teller", "Customer"],
        [
            ["Scope", "All 6 branches", "Own branch", "Own branch", "Own accounts"],
            ["View accounts / transactions", "All", "Own branch", "Own branch", "Own only"],
            ["Deposit / withdraw / transfer", "\u2014", "\u2014", "Yes", "Transfer from own accounts"],
            ["Open account", "Any branch", "\u2014", "Own branch", "\u2014"],
            ["Freeze / close account", "Yes", "Freeze / unfreeze", "\u2014", "\u2014"],
            ["Approve / reject loans", "Yes", "Own branch", "\u2014", "\u2014"],
            ["Disburse loans", "Yes", "Own branch", "\u2014", "\u2014"],
            ["Apply / repay loan", "\u2014", "\u2014", "\u2014", "Yes"],
            ["Manage users and roles", "Yes", "\u2014", "\u2014", "\u2014"],
            ["View audit logs", "Yes", "\u2014", "\u2014", "\u2014"],
            ["Manage beneficiaries / profile", "\u2014", "\u2014", "\u2014", "Yes"],
        ],
        widths=[1.85, 1.05, 1.15, 1.0, 1.45],
        size=7.7,
        caption="Table C.4 \u2014 What each role can do (enforced by the API, not just hidden in the UI).",
    )

    doc.add_heading("C.6 Application Surfaces", level=2)
    para(doc,
         "The MongoDB edition exposes **26 views** across four authenticated workspaces plus the login "
         "page. Routing is handled by React Router, and every workspace route is wrapped in a "
         "`RequireRole` guard that redirects unauthenticated visitors to the login page and wrong-role "
         "visitors to their own home page.")
    data_table(
        doc,
        ["Workspace", "Views", "Highlights"],
        [
            ["Login", "1", "Split-screen sign-in with one-click demo accounts for all four roles."],
            ["Customer", "8",
             "Dashboard (balances, recent activity, loans), accounts, account detail with CSV statement, transfer, loans (apply/repay), beneficiaries, notifications, profile with phone management."],
            ["Branch manager", "6",
             "Branch overview with charts, account search and freeze, customer lookup, transaction monitor, loan approval queue (approve / reject / disburse), staff list."],
            ["Administrator", "8",
             "Global overview, branch creation, employee creation, customer directory, account status management, loan oversight, user/role management, audit log."],
            ["Teller", "3", "Counter overview, deposit / withdraw / transfer operations with account lookup, open-account wizard."],
        ],
        widths=[1.15, 0.55, 4.8],
        size=8.0,
        caption="Table C.5 \u2014 The 26 views of the MongoDB edition.",
    )

    doc.add_heading("C.7 Authentication and Money Safety", level=2)
    for b in [
        "**Passwords** are hashed with bcrypt (cost 10); the plain demo passwords exist only in `CREDENTIALS.md`.",
        "**Sessions** are stateless JWTs (8 h) delivered in an `httpOnly`, `sameSite=lax` cookie, so JavaScript in the page cannot read the token.",
        "**Authorisation** is enforced twice: the router mounts each workspace behind a role guard, and every service re-checks ownership or branch scope (a customer can only transfer from an account they own; a manager can only decide loans of their own branch).",
        "**Balance updates** use guarded atomic updates: `findOneAndUpdate({ accountNo, status: 'active', balance: { $gte: amount } }, { $inc: { balance: -amount } })`. If the filter does not match, nothing is debited and the API returns 400.",
        "**Multi-account operations** (transfers) compensate the debit and credit on failure. The integration tests verify both the success path and the insufficient-funds path, including that balances are unchanged after a rejection.",
        "**Audit trail**: transfers, deposits, withdrawals, loan decisions, disbursements, account status changes and user-role changes are written to `auditLogs` with actor, role, entity and timestamp.",
    ]:
        bullet(doc, b)

    doc.add_heading("C.8 Seeded Volume and Demo Logins", level=2)
    data_table(
        doc,
        ["Collection", "Rows", "Collection", "Rows"],
        [
            ["people", "36", "loans", "16"],
            ["branches", "6", "users", "23"],
            ["employees", "12", "beneficiaries", "20"],
            ["customers", "20", "notifications", "23"],
            ["accounts", "48", "auditLogs", "30"],
            ["transactions", "566", "login roles", "1 admin, 6 managers, 4 tellers, 12 customers"],
        ],
        widths=[1.5, 1.2, 1.5, 2.3],
        size=8.2,
        caption="Table C.6 \u2014 Seeded documents (deterministic generator, same data on every run).",
    )
    para(doc,
         "All plain-text demo logins (role, name, e-mail, password, branch and account types) are collected "
         "in **CREDENTIALS.md** at the project root so they can be typed into the login form manually. The "
         "same password is reused per role: `Admin@2026`, `Manager@2026`, `Teller@2026`, `Customer@2026`.")

    doc.add_heading("C.9 Interface", level=2)
    screenshot(doc, "rpt-login.png", 6.3,
               "Figure C.1 \u2014 Login page with demo-account quick fill and the Oracle/MongoDB source switch (top right).")
    screenshot(doc, "rpt-admin.png", 6.3,
               "Figure C.2 \u2014 Administrator view: bank-wide KPIs, branch performance, user counts and loan status.")
    screenshot(doc, "rpt-manager.png", 6.3,
               "Figure C.3 \u2014 Branch manager view: branch KPIs, transaction mix and loan exposure.")
    screenshot(doc, "rpt-customer.png", 6.3,
               "Figure C.4 \u2014 Customer view: own accounts, recent activity and loans.")
    screenshot(doc, "rpt-teller.png", 6.3,
               "Figure C.5 \u2014 Teller view: counter operations with account lookup and deposit/withdraw/transfer tabs.")

    doc.add_heading("C.10 Running the MongoDB Edition", level=2)
    code_block(doc, """# 1. Database (MongoDB must be running on localhost:27017)
cd backend
npm install
npm run seed          # creates pakbank, validators, indexes, demo data, CREDENTIALS.md

# 2. API + UI
npm start             # http://localhost:5000
cd ../frontend
npm install
npm run dev           # http://localhost:5173 -> click "MongoDB" in the header

# 3. Automated checks
cd ../backend
npm test              # 11 integration tests against pakbank_test""")
    para(doc,
         "Both data sources appear in the same UI: the **Oracle FreeSQL** switch leads to the read-only "
         "analytics console described in the main report, and **MongoDB** leads to the authenticated "
         "banking application documented here. The Oracle console requires FreeSQL credentials in "
         "`backend/.env`; the MongoDB application only requires the local MongoDB service.")
    page_break(doc)
