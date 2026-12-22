"""Sections 7-11 of the Project Walkthrough PDF: JSON, connections, setup, live demo, troubleshooting."""
from reportlab.lib.units import mm
from reportlab.platypus import Spacer

from wpdf_helpers import B, CODE, H2, H3, NOTE, P, SECTION, TBL

MONGO_HOME = r'<MONGO_HOME>'
MONGO_BIN = MONGO_HOME + r'\bin'


def story():
    out = []

    # ------------------------------------------------------------------ 7
    out += SECTION('7. How a JSON Document Is Built')
    out += [
        P('A MongoDB "document" looks like JSON, but it is stored as BSON (Binary JSON). The journey '
          'from code to database and back has five steps.'),
        H3('Step 1 - the application builds a plain JavaScript object'),
        P('In backend/mongo/seedData.js the generator pushes ordinary objects into arrays. The account '
          'objects look like this (real values from the seed):'),
    ]
    out += CODE("""const account = {
  accountNo: 1000,
  branchId: 1,
  type: 'savings',
  balance: 0,                       // later set from the transaction running balance
  status: 'active',
  owners: [
    { personId: 1, ownershipType: 'Primary', since: new Date(Date.UTC(2019, 0, 3, 10)) },
    { personId: 4, ownershipType: 'Joint',   since: new Date(Date.UTC(2020, 0, 17, 10)) }
  ],
  openedAt: new Date(Date.UTC(2019, 0, 4, 10)),
  closedAt: null,
  interestRate: 6.5                // only savings accounts have this
};""")
    out += [
        H3('Step 2 - the driver serialises the object to BSON'),
        P('db.collection("accounts").insertOne(account) sends the object to the server. The driver '
          'maps each JavaScript value to a BSON type:'),
    ]
    out += TBL(
        ['JavaScript value', 'BSON type', 'Looks like in mongosh'],
        [
            ['1000, 1 (whole number)', 'int32 / int64', ('code', '1000')],
            ['6.5, 156000.5', 'double', ('code', '6.5')],
            ["'savings'", 'string', ('code', "'savings'")],
            ['new Date(...)', 'date', ('code', "ISODate('2019-01-04T10:00:00.000Z')")],
            ['[ ... ]', 'array', ('code', '[ { ... }, { ... } ]')],
            ['{ personId: 1 }', 'embedded document', ('code', '{ personId: 1 }')],
            ['true / null', 'bool / null', ('code', 'true / null')],
            ['(added automatically)', 'ObjectId', ('code', "ObjectId('6b2aac3b...')")],
        ],
        widths=[52 * mm, 40 * mm, 82 * mm],
    )
    out += [
        H3('Step 3 - the server stores it and adds _id'),
        P('Every document gets a unique _id (an ObjectId) if it does not have one. The collection '
          'validator runs first: if the document breaks the $jsonSchema rule it is rejected with '
          '"Document failed validation" and nothing is stored.'),
        H3('Step 4 - reading it back'),
        P('findOne({accountNo: 1000}) returns the same object plus _id, with dates as BSON dates. '
          'mongosh prints them as ISODate(...); the Node driver returns real Date objects.'),
        H3('Step 5 - the API turns it into JSON for the browser'),
        P('Express res.json(doc) runs JSON.stringify. Dates become ISO strings, ObjectIds become hex '
          'strings, and numbers stay numbers. The React app receives:'),
    ]
    out += CODE("""{
  "_id": "6b2aac3b42829498ab514227",
  "accountNo": 1000, "branchId": 1, "type": "savings", "balance": 156000,
  "status": "active",
  "owners": [ { "personId": 1, "ownershipType": "Primary", "since": "2019-01-03T10:00:00.000Z" } ],
  "openedAt": "2019-01-04T10:00:00.000Z", "closedAt": null, "interestRate": 6.5
}""")
    out += NOTE('Why it matters',
                'JSON is text; BSON is binary and typed. That is why a MongoDB number can be int or '
                'double, why dates are not strings, and why _id exists even though you never inserted it.')

    # ------------------------------------------------------------------ 8
    out += SECTION('8. How the Connection Is Built')
    out += [H2('8.1 MongoDB connection string')]
    out += [P('A connection string (URI) has this shape:')]
    out += CODE("""mongodb://[username:password@]host[:port][/database][?option=value&option=value...]

mongodb://127.0.0.1:27017                 -> local server, default port, no auth
mongodb://127.0.0.1:27017/pakbank         -> same, default database pakbank
mongodb://user:pass@host1:27017,host2:27017/pakbank?replicaSet=rs0&authSource=admin
mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/pakbank   -> Atlas (SRV record, TLS)""")
    for text in [
        'host:port - where the mongod (or mongos) listens. Default port is 27017.',
        'database - what "use pakbank" would select; optional because the driver can choose per call.',
        'authSource - which database holds the username/password. Required when auth is enabled.',
        'replicaSet - lets the driver do transactions and automatic failover.',
        '+srv - DNS lookup of the host list, used by MongoDB Atlas with TLS.',
        'This project uses no credentials locally, so the URI is simply mongodb://127.0.0.1:27017.',
    ]:
        out.append(B(text))
    out += [H2('8.2 From .env to a live client')]
    out += [P('backend/.env (never committed - .env.example is the template):')]
    out += CODE("""MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=pakbank""")
    out += [P('backend/mongo/db.js:')]
    out += CODE("""const { MongoClient } = require('mongodb');
let client = null, db = null;

async function initMongo() {
  if (db) return db;
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const dbName = process.env.MONGODB_DB || 'pakbank';
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();               // opens the connection pool
  db = client.db(dbName);
  await db.command({ ping: 1 });         // proves the server answers
  return db;
}""")
    for text in [
        'dotenv loads backend/.env into process.env when server.js starts (require("dotenv").config()).',
        'MongoClient is created once; the driver keeps a pool of connections internally and reuses them.',
        'serverSelectionTimeoutMS: 8000 means "fail after 8 s if no server can be reached" instead of hanging.',
        'ping: 1 is a cheap server command that verifies the connection really works.',
        'getDb() throws if initMongo() was never called, and every route uses it.',
        'If MongoDB is down, server.js logs "MongoDB source unavailable: connect ECONNREFUSED..." and '
        'keeps running: Oracle routes still work, /api/mongo routes return errors.',
    ]:
        out.append(B(text))

    out += [H2('8.3 Oracle connection')]
    out += [P('Oracle uses a connect string of the form host:port/service_name instead of a URI:')]
    out += CODE("""DB_USER=banklab
DB_PASSWORD=<schema password>
DB_CONNECT_STRING=localhost:1521/XEPDB1      # local Oracle XE (PDB service)
# DB_CONNECT_STRING=tcps://<host>:1522/<service>   # Oracle FreeSQL (TLS)""")
    out += [P('backend/db.js opens a connection POOL once at startup: poolMin 1, poolMax 4, '
              'poolIncrement 1, poolTimeout 60 s, queueTimeout 15 s. Every query borrows a connection, '
              'runs, and returns it. Thin mode speaks the Oracle protocol directly (no Oracle Instant '
              'Client), and TLS for tcps:// works out of the box.')]
    out += [H2('8.4 Pool vs single client')]
    out += TBL(
        ['', 'Oracle pool (this project)', 'MongoDB client (this project)'],
        [
            ['Created by', ('code', 'oracledb.createPool(...)'), ('code', 'new MongoClient(uri)')],
            ['Reused',
             'Many short-lived connections borrowed per request',
             'One client object with an internal connection pool'],
            ['Closed by', ('code', 'pool.close(10)'), ('code', 'client.close()')],
            ['If unavailable', 'Oracle routes return 503 with an ORA code', 'Mongo routes fail; server keeps running'],
        ],
        widths=[26 * mm, 74 * mm, 74 * mm],
    )

    # ------------------------------------------------------------------ 9
    out += SECTION('9. Setup and Running (Windows, cmd.exe)')
    out += [H2('9.1 Prerequisites')]
    for text in [
        'Windows 10/11 with cmd.exe (PowerShell also works, with the npm.cmd note below).',
        'Node.js 18 or newer (this machine: Node 26). npm comes with it.',
        'MongoDB Community Server for Windows (zip or MSI).',
        'Oracle Database XE (or a FreeSQL account) - optional: the app still runs on MongoDB alone.',
        'About 2 GB of disk space for the databases and node_modules folders.',
    ]:
        out.append(B(text))

    out += [H2('9.2 MongoDB from zero in cmd.exe')]
    out += [P('Open cmd (Win+R -> cmd). Commands below assume you extract to C:\\mongodb; replace the '
              'version number with yours.')]
    out += [H3('Step 1 - folders')]
    out += CODE(r"""mkdir C:\mongodb
mkdir C:\mongodb\data
mkdir C:\mongodb\log""")
    out += [H3('Step 2 - download and extract')]
    out += [P('From https://www.mongodb.com/try/download/community choose Windows / zip. Then in cmd '
              '(Windows 10+ has tar.exe, which also reads zip files):')]
    out += CODE(r"""cd /d C:\mongodb
tar -xf mongodb-windows-x86_64-8.0.21.zip
dir""")
    out += [H3('Step 3 - start the server (keep this window open)')]
    out += CODE(r"""C:\mongodb\mongodb-win32-x86_64-windows-8.0.21\bin\mongod.exe ^
  --dbpath C:\mongodb\data ^
  --logpath C:\mongodb\log\mongod.log ^
  --bind_ip 127.0.0.1 ^
  --port 27017""")
    out += [P('(In cmd the ^ joins lines; you can also type it all on one line.)')]
    out += TBL(
        ['Flag', 'Meaning'],
        [
            ['--dbpath', 'Folder where the data files live. It must exist and be writable.'],
            ['--logpath', 'Write the server log to this file instead of the console.'],
            ['--bind_ip 127.0.0.1', 'Listen only on this machine (safer than 0.0.0.0).'],
            ['--port 27017', 'The standard MongoDB port.'],
        ],
        widths=[40 * mm, 134 * mm],
    )
    out += [H3('Step 4 - check it is up')]
    out += CODE(r"""netstat -ano | findstr :27017
:: or in PowerShell:
Get-NetTCPConnection -LocalPort 27017 -State Listen""")
    out += [H3('Step 5 - connect with mongosh (second cmd window)')]
    out += [P('mongosh is a separate download ("MongoDB Shell" on the download page, a zip with bin\\mongosh.exe). Extract it next to MongoDB and run:')]
    out += CODE(r"""C:\mongodb\mongosh-2.7.0-win32-x64\bin\mongosh.exe "mongodb://127.0.0.1:27017" """.rstrip())
    out += [H3('Step 6 - create and use a database')]
    out += CODE("""use pakbank          // switch (creates it on first write)
show dbs             // it appears after the first document
show collections""")
    out += [H3('Step 7 - where the data lives')]
    out += [P('Everything you insert is written under C:\\mongodb\\data and survives closing mongosh and '
              'restarting mongod. Deleting that folder deletes every database.')]
    out += [H3('Step 8 - stop')]
    out += [P('Press Ctrl+C in the mongod window (or close it). The mongosh window can simply be closed.')]
    out += NOTE('Optional: run it as a Windows service',
                'The MSI installer can register MongoDB as a service, or an administrator can run '
                'mongod --config with a mongod.cfg and sc.exe create. The zip method above needs no '
                'admin rights.')

    out += [H2('9.3 Oracle database and schema')]
    out += [P('With Oracle XE installed locally, create the project user once (as SYSDBA):')]
    out += CODE(r"""sqlplus / as sysdba
SQL> alter session set container=XEPDB1;
SQL> create user banklab identified by "<password>" default tablespace users quota unlimited on users;
SQL> grant connect, resource, create view, create sequence, create trigger, create table,
  2  create procedure to banklab;
SQL> exit""")
    out += [P('Then put the credentials in backend/.env and load the scripts with the project runner:')]
    out += CODE(r"""cd /d C:\DBProject_BankAccountsandTransactions\bank-accounts-db-project\backend
node scripts/run-sql.js ../sql/schema.sql
node scripts/run-sql.js ../sql/data.sql
node scripts/run-sql.js ../sql/queries.sql
node scripts/run-sql.js ../sql/constraint_tests.sql --expect-errors""")
    out += [P('Without a local Oracle you can use Oracle FreeSQL: sign in, open the SQL Worksheet, run '
              'each script one statement at a time (the worksheet stops at the first error), and put the '
              'TCPS connect string in DB_CONNECT_STRING.')]

    out += [H2('9.4 Backend')]
    out += CODE(r"""cd /d C:\DBProject_BankAccountsandTransactions\bank-accounts-db-project\backend
npm install
npm run seed        :: builds pakbank and writes CREDENTIALS.md (safe to repeat)
npm start           :: API on http://localhost:5000""")
    out += [P('In PowerShell, if npm is blocked ("running scripts is disabled"), use npm.cmd instead of '
              'npm. In cmd.exe plain npm works. For development with auto-restart use npm run dev.')]

    out += [H2('9.5 Frontend')]
    out += CODE(r"""cd /d C:\DBProject_BankAccountsandTransactions\bank-accounts-db-project\frontend
npm install
npm run dev""")
    out += [P('Open http://localhost:5173. The header switch selects Oracle FreeSQL (analytics console) '
              'or MongoDB (banking app). A production build is made with npm run build.')]

    out += [H2('9.6 Demo logins (all 23 are in CREDENTIALS.md)')]
    out += TBL(
        ['Role', 'Login', 'Password'],
        [
            ['Administrator', ('code', 'admin@pakbank.local'), ('code', 'Admin@2026')],
            ['Branch manager', ('code', 'manager.isb@pakbank.local'), ('code', 'Manager@2026')],
            ['Teller', ('code', 'teller.isb@pakbank.local'), ('code', 'Teller@2026')],
            ['Customer', ('code', 'fatima.zahra@pakbankmail.pk'), ('code', 'Customer@2026')],
        ],
        widths=[36 * mm, 78 * mm, 60 * mm],
    )

    # ------------------------------------------------------------------ 10
    out += SECTION('10. Live Demo: Adding a Collection and Documents in MongoDB')
    out += [
        P('This section is a script you can follow in front of your instructor. Everything is typed in '
          'mongosh and can be repeated safely.'),
        H2('10.1 The words in plain English'),
    ]
    out += TBL(
        ['MongoDB word', 'SQL word', 'Plain meaning', 'Example here'],
        [
            ['database', 'schema / database', 'A named container of collections', ('code', 'pakbank')],
            ['collection', 'table', 'A group of similar documents', ('code', 'feedback')],
            ['document', 'row', 'One JSON-like record', ('code', '{ name: "Ali", rating: 5 }')],
            ['field', 'column', 'One key/value inside a document', ('code', 'rating: 5')],
            ['validator', 'CHECK / NOT NULL', 'Rules a document must satisfy to be saved', ('code', '$jsonSchema')],
            ['index', 'index', 'A lookup structure that makes searches fast (and can enforce unique)', ('code', '{ customerNo: 1 }')],
            ['ObjectId', '(no equivalent)', 'Auto-generated 12-byte identifier (_id)', ('code', "ObjectId('6b2a...')")],
        ],
        widths=[26 * mm, 30 * mm, 62 * mm, 56 * mm],
    )

    out += [H2('10.2 Connect')]
    out += CODE(r"""C:\mongodb\mongosh-2.7.0-win32-x64\bin\mongosh.exe "mongodb://127.0.0.1:27017"
use pakbank""")

    out += [H2('10.3 Create the collection with fields and rules')]
    out += [P('createCollection takes the name and options. The validator describes which fields exist, '
              'their types and which are required:')]
    out += CODE("""db.createCollection("feedback", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["customerNo", "name", "rating", "createdAt"],
    properties: {
      customerNo: { bsonType: "int",    minimum: 101,
                    description: "customer who gave the feedback" },
      name:       { bsonType: "string", minLength: 1, maxLength: 50 },
      rating:     { bsonType: "int",    minimum: 1, maximum: 5,
                    description: "1 = very bad ... 5 = excellent" },
      comment:    { bsonType: ["string", "null"], maxLength: 500 },
      channel:    { enum: ["branch", "phone", "online", "ATM"] },
      createdAt:  { bsonType: "date" }
    }
  } },
  validationLevel: "strict",
  validationAction: "error"
})""")
    out += [P('Explain each field: customerNo links to a customer (a reference, like a foreign key, but '
              'not enforced by MongoDB), name is text, rating is a whole number 1-5, comment is optional, '
              'channel is limited to four values (like a CHECK IN (...)), and createdAt is a date.')]
    out += [P('A shorter version is also valid - the validator is optional:')]
    out += CODE('db.createCollection("feedback")   // no rules, any document accepted')

    out += [H2('10.4 Add documents')]
    out += CODE("""// one document
db.feedback.insertOne({
  customerNo: 101, name: "Ayesha Malik", rating: 5,
  comment: "Fast service at the Blue Area branch", channel: "branch",
  createdAt: new Date()
})

// several at once
db.feedback.insertMany([
  { customerNo: 102, name: "Bilal Siddiqui", rating: 4, comment: "Good app",
    channel: "online", createdAt: new Date() },
  { customerNo: 103, name: "Fatima Zahra", rating: 2, comment: null,
    channel: "ATM",    createdAt: new Date() },
  { customerNo: 101, name: "Ayesha Malik", rating: 3, comment: "Slow queue",
    channel: "branch", createdAt: new Date() }
])""")
    out += [P('Each insert returns {acknowledged: true, insertedIds: {...}}. The _id values are generated automatically.')]

    out += [H2('10.5 Read and query')]
    out += CODE("""show collections
db.feedback.find()                                   // everything
db.feedback.findOne({ customerNo: 102 })              // first match
db.feedback.find({ rating: { $gte: 4 } })             // filter: rating >= 4
db.feedback.find({ channel: "branch" }, { name: 1, rating: 1, _id: 0 })  // projection
db.feedback.countDocuments()                          // total
db.feedback.find().sort({ rating: -1 }).limit(2)      // top 2 by rating
db.feedback.aggregate([                              // average rating per channel
  { $group: { _id: "$channel", avgRating: { $avg: "$rating" }, n: { $sum: 1 } } },
  { $sort: { avgRating: -1 } }
])""")

    out += [H2('10.6 Update and delete')]
    out += CODE("""db.feedback.updateOne({ customerNo: 103 }, { $set: { comment: "Resolved by phone" } })
db.feedback.updateMany({}, { $inc: { rating: 0 } })     // harmless demo of $inc
db.feedback.deleteOne({ customerNo: 102 })
db.feedback.countDocuments()""")

    out += [H2('10.7 Prove the rules work')]
    out += CODE("""db.feedback.insertOne({ customerNo: 999, name: "No rating", createdAt: new Date() })
// -> MongoServerError: Document failed validation

db.feedback.insertOne({ customerNo: 104, name: "Bad rating", rating: 9,
                        createdAt: new Date() })
// -> Document failed validation (maximum is 5)""")
    out += [P('This is the MongoDB equivalent of an Oracle ORA-02290 check-constraint error.')]

    out += [H2('10.8 Add an index')]
    out += CODE("""db.feedback.createIndex({ customerNo: 1 })          // fast lookups by customer
db.feedback.createIndex({ createdAt: -1 })          // newest first
db.feedback.getIndexes()                            // show them""")

    out += [H2('10.9 Clean up')]
    out += CODE("""db.feedback.drop()      // removes the collection and its documents
show collections""")

    out += [H2('10.10 The same thing inside the project')]
    for text in [
        'backend/mongo/setup.js lists every collection in COLLECTIONS and its rules in VALIDATORS, then '
        'creates them (and their indexes) in setupCollections().',
        'backend/mongo/seedData.js generates the documents as JS objects and backend/mongo/seed.js '
        'inserts them - exactly the insertMany step above.',
        'backend/mongo/routes/*.js read and write those collections through the driver; the React pages '
        'call those routes.',
        'npm run seed in backend/ drops and rebuilds the database, so a collection created by hand in '
        'mongosh disappears after it. Anything you want to keep must be added to setup.js/seedData.js.',
    ]:
        out.append(B(text))

    out += [H2('10.11 What to say to the instructor')]
    out += [P('"MongoDB stores data as documents inside collections - the equivalent of rows in tables. '
              'I create a collection with db.createCollection, optionally with a $jsonSchema validator '
              'that enforces field names, types and ranges, then insert documents with insertOne or '
              'insertMany. find filters and projects them, updateOne changes fields with $set or $inc, '
              'and indexes make the queries fast. The validator rejects invalid documents, just like a '
              'CHECK constraint in SQL."')]

    # ------------------------------------------------------------------ 11
    out += SECTION('11. Troubleshooting')
    out += TBL(
        ['Symptom', 'Cause', 'Fix'],
        [
            ['"Oracle source unavailable" in the API log', 'No DB_* values or Oracle is down',
             'Fill backend/.env; check the Oracle listener on 1521. The Mongo half still works.'],
            ['"MongoDB source unavailable"', 'mongod is not running',
             'Start mongod (section 9.2), or fix MONGODB_URI.'],
            ['connect ECONNREFUSED 127.0.0.1:27017', 'Nothing listens on the port',
             'Start mongod; check with netstat -ano | findstr 27017.'],
            ['ORA-01017', 'Wrong Oracle user/password', 'Correct DB_USER / DB_PASSWORD.'],
            ['ORA-12541 / ORA-12170', 'No listener or wrong connect string',
             'Use host:port/service, e.g. localhost:1521/XEPDB1 (tcps:// for FreeSQL).'],
            ['ORA-00001 in data.sql', 'Rows already exist', 'Run schema.sql first (it cleans up), then data.sql.'],
            ['Login fails in the banking app', 'Database was not seeded or password changed',
             'Run npm run seed in backend/ and use a login from CREDENTIALS.md.'],
            ['Dashboard shows a connection error', 'Backend not running or CORS mismatch',
             'Start the API on 5000; CORS_ORIGIN must equal http://localhost:5173.'],
            ['npm error ENOENT ... package.json', 'npm run from the project root',
             'cd into backend/ or frontend/ first - each app has its own package.json.'],
            ['npm blocked in PowerShell', 'Execution policy forbids npm.ps1', 'Use npm.cmd, or run in cmd.exe.'],
            ['EADDRINUSE on 5000 / 5173 / 27017', 'Something already listens there',
             'Find it: Get-NetTCPConnection -LocalPort 5000 | Select OwningProcess; stop it.'],
            ['mongod exits immediately', 'dbpath missing or locked by another mongod',
             'mkdir the data folder; only one mongod may use a dbpath.'],
            ['mongosh not found', 'Shell is a separate download', 'Download the MongoDB Shell zip (section 9.2).'],
            ['Constraint test shows no error', 'Worksheet stops at the first error',
             'Run each statement in constraint_tests.sql individually.'],
        ],
        widths=[42 * mm, 42 * mm, 90 * mm],
    )

    return out
