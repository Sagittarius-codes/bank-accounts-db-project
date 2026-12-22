"""Sections 12-13: question bank and cheat sheet."""
from wpdf_helpers import CODE, H2, P, QA, SECTION

QUESTIONS = [
    # (group, [(question, answer), ...])
    ('General and architecture', [
        ('What is this project?',
         'A bank accounts and transactions system built twice: a relational Oracle edition (SQL design, '
         'analytics console, SQL playground) and a MongoDB edition (document database plus a login-based '
         'banking application), served by one React frontend and one Express backend.'),
        ('Why implement the same domain in two databases?',
         'To compare relational and document modelling: Oracle shows normalisation, keys and declarative '
         'integrity; MongoDB shows embedded documents, flexible schemas, validators and application-level '
         'integrity.'),
        ('Does the browser talk to the database directly?',
         'No. The browser only calls the Express API over HTTP; the API owns the Oracle pool and the '
         'MongoDB client.'),
        ('How does the frontend reach the backend?',
         'The Vite dev server proxies every /api request to http://localhost:5000 (frontend/vite.config.js).'),
        ('Which edition is read-only?',
         'The Oracle console: it only reads (plus creating/dropping views in the SQL Playground). The '
         'MongoDB app performs real writes.'),
        ('What happens if MongoDB is down when the server starts?',
         'server.js logs "MongoDB source unavailable" and keeps running; Oracle routes still work. It '
         'exits only when neither database is reachable.'),
        ('Where are the two editions linked in the UI?',
         'The header source switch: "Oracle FreeSQL" opens the analytics console, "MongoDB" opens the '
         'banking app (frontend/src/App.jsx).'),
    ]),
    ('Relational design', [
        ('What normal form is the Oracle schema in?',
         'BCNF (the report walks UNF -> 1NF -> 2NF -> 3NF -> BCNF). Every determinant is a candidate key '
         'in the final tables.'),
        ('What is a candidate key?',
         'A minimal attribute set that uniquely identifies a row, e.g. PersonID in PERSON, AccountNo in '
         'ACCOUNT, (AccountNo, PersonID) in ACCOUNT_OWNER.'),
        ('Give a functional dependency in ACCOUNT.',
         'AccountNo -> BranchID, Balance (and AccountNo -> everything else, because it is the key).'),
        ('Why is CUSTOMER a separate table from PERSON?',
         'PERSON holds shared attributes; CUSTOMER holds only customer-specific ones (email). This avoids '
         'NULLs for employees and duplicates of names.'),
        ('Overlapping or disjoint subtypes - which are which?',
         'CUSTOMER / EMPLOYEE are overlapping (one person can be both). SAVINGS_ACCOUNT / '
         'CHECKING_ACCOUNT are disjoint (an account is one or the other).'),
        ('Why is ACCOUNT_OWNER needed?',
         'It resolves the many-to-many relationship between accounts and people, with the extra attribute '
         'OwnershipType (Primary/Joint).'),
        ('How is the multivalued phone attribute handled?',
         'CUSTOMER_PHONE with a composite key (CustomerID, PhoneNumber) - one row per phone.'),
        ('How is the union type modelled?',
         'TRANSACTION_INITIATOR has nullable CustomerID and EmployeeID plus a CHECK requiring exactly one '
         'of them (chk_init_xor).'),
    ]),
    ('Oracle', [
        ('Primary key vs unique constraint?',
         'A primary key is unique AND not null, one per table; a unique constraint allows several NULLs '
         '(Oracle) and a table may have many (e.g. uq_branch_manager makes the manager relationship 1:1).'),
        ('What does chk_init_xor enforce?',
         '(CustomerID is filled AND EmployeeID is null) OR the opposite - exactly one initiator type.'),
        ('Why are triggers needed for the account subtypes?',
         'A CHECK constraint cannot query another table, so a trigger checks SAVINGS_ACCOUNT against '
         'CHECKING_ACCOUNT and raises ORA-20001/ORA-20002 on a violation.'),
        ('What do the sequences do?',
         'Generate primary keys: seq_person (1), seq_account (1000), seq_trans (5000). NOCACHE keeps them '
         'gap-free in the demo.'),
        ('What does Query D demonstrate?',
         'INTERSECT: people who own both a savings and a checking account (rows present in both result '
         'sets).'),
        ('What does Query E demonstrate?',
         'MINUS: account owners who appear in the owner list but not in the transaction list, i.e. no '
         'transactions on any of their accounts.'),
        ('Why does Query F show person 1 twice?',
         'The subtypes are overlapping - he is both customer and employee - and UNION keeps the two rows '
         'because the RoleLabel differs.'),
        ('What can you run in the SQL Playground?',
         'One statement at a time, limited to SELECT, WITH, CREATE [OR REPLACE] VIEW and DROP VIEW; results '
         'are capped at 500 rows.'),
        ('Why is DML blocked in the playground?',
         'To keep the shared demo schema read-only: INSERT/UPDATE/DELETE/DDL could corrupt the seeded data.'),
        ('What does ORA-00942 mean?',
         '"Table or view does not exist" - a typo or an object not created in this schema. The UI displays '
         'the code and message.'),
    ]),
    ('MongoDB', [
        ('What is a collection and what is a document?',
         'A collection groups documents (like a table groups rows); a document is one BSON/JSON-like '
         'record of field/value pairs (like a row).'),
        ('What is BSON and how does it differ from JSON?',
         'Binary JSON with richer types: int32/int64, double, date, ObjectId, binary. JSON only has '
         'strings, numbers, booleans, null, arrays and objects.'),
        ('What is _id / ObjectId?',
         'Every document has a unique _id (default: a 12-byte ObjectId generated by the driver/server). '
         'It plays the role of a primary key.'),
        ('Do MongoDB documents have a fixed schema?',
         'No - collections are schemaless by default - but this project adds $jsonSchema validators so the '
         'database enforces structure on writes.'),
        ('How are foreign keys handled without JOINs and FKs?',
         'By references (a personId field inside owners) checked in application code, plus validators and '
         'unique indexes. MongoDB does not enforce referential integrity.'),
        ('How does a $jsonSchema validator work?',
         'It is attached to the collection; on every insert/update the server validates bsonType, '
         'required fields, enum, minimum/maximum, pattern and more. Invalid writes fail with "Document '
         'failed validation".'),
        ('What does the $expr rule on accounts enforce?',
         'Disjointness: savings has a numeric interestRate and no overdraftLimit; checking the opposite - '
         'the MongoDB counterpart of the Oracle triggers.'),
        ('What is an index and why create one?',
         'A sorted structure keyed by fields so the server does not scan every document. Unique indexes '
         'also enforce uniqueness (email, accountNo). This project also uses partial and compound indexes.'),
        ('Embedded vs referenced data - examples here?',
         'Embedded: owners[], initiator{}, payments[], phones[]. Referenced: accountNo in transactions, '
         'personId in owners, branchId everywhere. Embedding = one read gets everything; referencing = '
         'shared data stays in one place.'),
        ('How is a transfer kept consistent without multi-document transactions?',
         'The debit is one atomic findOneAndUpdate with balance >= amount and $inc -amount; then the credit; '
         'on failure compensating updates undo them. On a replica set it would upgrade to a real transaction.'),
        ('How do you create a collection in mongosh?',
         'db.createCollection("name", { validator: ... }) - or implicitly by inserting into it: '
         'db.name.insertOne({...}).'),
        ('What error appears when a document violates the validator?',
         'MongoServerError: Document failed validation (code 121).'),
    ]),
    ('Security', [
        ('How are passwords stored?',
         'As bcrypt hashes (cost 10) in users.passwordHash; the plain password is never stored or returned.'),
        ('What is a JWT and what is inside this one?',
         'A signed token with claims: sub (user id), email, role, personId, branchId, customerNo, '
         'employeeNo, name, expiry (8 h). The signature makes it tamper-proof.'),
        ('Where is the token stored and why?',
         'In an httpOnly cookie (pakbank_token), so JavaScript cannot read it - this limits XSS damage. '
         'sameSite=lax and secure in production add protection.'),
        ('How does the server authorize a request?',
         'requireAuth verifies the JWT and sets req.user; requireRole checks the role; handlers check '
         'branchId or account ownership.'),
        ('Why cannot a teller serve another branch?',
         'Routes compare the request data with req.user.branchId (from the token), e.g. teller operations '
         'look up the customer inside the teller\'s branch.'),
        ('What is the audit log for?',
         'It records who did what, when and from where (actor, action, entity, IP) for sensitive actions - '
         'a security and accountability trail, shown to admins in the UI.'),
    ]),
    ('REST API', [
        ('Give a GET and a POST example from this project.',
         'GET /api/accounts returns account rows. POST /api/sql/run {sql} executes playground SQL.'),
        ('When is POST used instead of GET?',
         'When the input is a body (long SQL text) or the operation is an action that is not safe/idempotent: '
         'SQL execution, login, transfer, deposit, loan approval.'),
        ('What do 400, 401, 403, 404, 409 and 503 mean here?',
         '400 invalid input/SQL; 401 not logged in; 403 wrong role; 404 not found; 409 conflict (inactive '
         'account); 503 Oracle credentials/listener problems.'),
        ('PUT vs PATCH in this project?',
         'PUT /api/mongo/me/profile replaces the profile fields; PATCH updates parts: '
         'PATCH /api/mongo/manager/accounts/:accountNo/status (freeze) or PATCH /api/mongo/admin/users/:id '
         '(role change).'),
        ('What is CORS and why is it configured with credentials?',
         'Browsers block cross-origin requests unless the server allows them. Because the app sends the auth '
         'cookie, the backend allows exactly http://localhost:5173 with credentials: true.'),
    ]),
    ('Setup and commands', [
        ('What are the parts of a MongoDB connection string?',
         'mongodb://[user:pass@]host[:port][/database][?options] - e.g. mongodb://127.0.0.1:27017/pakbank; '
         'Atlas uses mongodb+srv://... with TLS.'),
        ('What do the mongod flags do?',
         '--dbpath data folder, --logpath log file, --bind_ip interface to listen on, --port port (27017).'),
        ('Which .env variables are needed?',
         'Oracle: DB_USER, DB_PASSWORD, DB_CONNECT_STRING. MongoDB: MONGODB_URI, MONGODB_DB. Auth: '
         'JWT_SECRET, JWT_EXPIRES_IN. API: PORT, CORS_ORIGIN.'),
        ('How do you reset the demo data?',
         'cd backend, then npm run seed - it drops pakbank, recreates validators and indexes, reseeds and '
         'rewrites CREDENTIALS.md. Oracle: re-run schema.sql then data.sql.'),
        ('Why npm.cmd instead of npm on this PC?',
         'PowerShell refuses to run npm.ps1 because of the execution policy. npm.cmd bypasses that; in '
         'cmd.exe plain npm works.'),
        ('How do you check whether a port is in use?',
         'netstat -ano | findstr :27017 in cmd, or Get-NetTCPConnection -LocalPort 27017 in PowerShell.'),
    ]),
]


def story():
    out = []
    out += SECTION('12. Question Bank (with model answers)')
    total = sum(len(qs) for _, qs in QUESTIONS)
    out += [P(f'{total} questions that can be asked about this project, grouped by topic. Answers are '
              'kept short on purpose - expand with an example from the code when answering in person.')]
    n = 0
    for group, qs in QUESTIONS:
        out += [H2(group)]
        for question, answer in qs:
            n += 1
            out += QA(f'Q{n}. {question}', answer)

    out += SECTION('13. Command Cheat Sheet')
    out += [H2('MongoDB server')]
    out += CODE(r"""C:\mongodb\mongodb-win32-x86_64-windows-8.0.21\bin\mongod.exe ^
  --dbpath C:\mongodb\data --logpath C:\mongodb\log\mongod.log ^
  --bind_ip 127.0.0.1 --port 27017
netstat -ano | findstr :27017""")
    out += [H2('mongosh')]
    out += CODE(r"""C:\mongodb\mongosh-2.7.0-win32-x64\bin\mongosh.exe "mongodb://127.0.0.1:27017"
use pakbank
show dbs
show collections
db.stats()""")
    out += [H2('Common shell commands')]
    out += CODE("""db.createCollection("feedback", { validator: { $jsonSchema: { ... } } })
db.feedback.insertOne({ ... })
db.feedback.insertMany([ ... ])
db.feedback.find({ rating: { $gte: 4 } }, { name: 1, rating: 1, _id: 0 })
db.feedback.findOne({ customerNo: 101 })
db.feedback.countDocuments()
db.feedback.find().sort({ rating: -1 }).limit(2)
db.feedback.updateOne({ customerNo: 103 }, { $set: { comment: "ok" } })
db.feedback.updateMany({}, { $inc: { rating: 0 } })
db.feedback.deleteOne({ customerNo: 102 })
db.feedback.createIndex({ customerNo: 1 }, { unique: true })
db.feedback.getIndexes()
db.feedback.drop()""")
    out += [H2('Backend')]
    out += CODE(r"""cd /d ...\bank-accounts-db-project\backend
npm install
npm run seed        :: rebuild MongoDB demo data + CREDENTIALS.md
npm start           :: API on :5000          npm run dev  :: auto-restart
npm test            :: 11 integration tests
node scripts/run-sql.js ../sql/schema.sql    :: Oracle scripts
node scripts/run-sql.js ../sql/constraint_tests.sql --expect-errors""")
    out += [H2('Frontend')]
    out += CODE(r"""cd /d ...\bank-accounts-db-project\frontend
npm install
npm run dev         :: http://localhost:5173
npm run build       :: production build in dist/""")
    out += [H2('Git')]
    out += CODE(r"""git status
git add -A
git commit -m "message"
git push origin main""")
    return out
