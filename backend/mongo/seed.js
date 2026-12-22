/**
 * Seeds the PakBank MongoDB database and writes CREDENTIALS.md.
 *
 * Usage:  npm run seed          (from backend/)
 * Re-runs are safe: the target database is dropped and rebuilt.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');
const { setupCollections } = require('./setup');
const { buildSeed, ROLE_PASSWORDS } = require('./seedData');

const ROOT = path.resolve(__dirname, '..', '..');

async function seedDatabase({ uri, dbName, writeCredentials = true }) {
  if (!/^pakbank(_test)?$/.test(dbName)) {
    throw new Error(`Refusing to seed database "${dbName}" - expected pakbank or pakbank_test.`);
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(dbName);
  await db.dropDatabase();
  await setupCollections(db);

  const seed = buildSeed();

  // Hash passwords once per role (they are shared demo passwords).
  const hashes = {};
  for (const [role, pwd] of Object.entries(ROLE_PASSWORDS)) {
    hashes[role] = await bcrypt.hash(pwd, 10);
  }

  const now = new Date();
  await db.collection('people').insertMany(
    seed.people.map((p) => ({
      personId: p.personId,
      firstName: p.firstName,
      lastName: p.lastName,
      dob: p.dob,
      cnic: p.cnic,
      createdAt: now,
    }))
  );

  await db.collection('branches').insertMany(seed.branches);

  const employeeDocs = seed.employees.map((e) => {
    const { email, ...rest } = e;
    return { ...rest, email, createdAt: now };
  });
  await db.collection('employees').insertMany(employeeDocs);

  await db.collection('customers').insertMany(seed.customers);

  await db.collection('accounts').insertMany(seed.accounts);

  await db.collection('transactions').insertMany(seed.transactions);

  await db.collection('loans').insertMany(seed.loans);

  const userDocs = seed.users.map((u) => {
    const { password, ...rest } = u;
    return {
      ...rest,
      passwordHash: hashes[u.role],
      createdAt: now,
      lastLoginAt: null,
    };
  });
  const userResult = await db.collection('users').insertMany(userDocs);
  const userIdByEmail = new Map();
  userDocs.forEach((u, i) => userIdByEmail.set(u.email, userResult.insertedIds[i]));

  await db.collection('beneficiaries').insertMany(
    seed.beneficiaries.map((b) => ({ ...b, createdAt: now }))
  );

  await db.collection('notifications').insertMany(
    seed.notifications.map((n) => ({
      userId: userIdByEmail.get(n.userEmail),
      title: n.title,
      body: n.body,
      read: n.read,
      createdAt: n.createdAt,
    }))
  );

  await db.collection('auditLogs').insertMany(
    seed.auditLogs.map((a) => ({
      ...a,
      actorUserId: userIdByEmail.get(a.actorEmail) || null,
      createdAt: a.createdAt,
    }))
  );

  // Counters for future API-generated business keys (next value = max + 1)
  await db.collection('counters').insertMany([
    { _id: 'accountNo', value: Math.max(...seed.accounts.map((a) => a.accountNo)) },
    { _id: 'transactionNo', value: Math.max(...seed.transactions.map((t) => t.transactionNo)) },
    { _id: 'loanNo', value: Math.max(...seed.loans.map((l) => l.loanNo)) },
  ]);

  // ---------------- CREDENTIALS.md ----------------
  if (writeCredentials) {
    const branchById = new Map(seed.branches.map((b) => [b.branchId, b]));
    const personById = new Map(seed.people.map((p) => [p.personId, p]));
    const accountRowsFor = (personId) =>
      seed.accounts
        .filter((a) => a.owners.some((o) => o.personId === personId))
        .map((a) => {
          const own = a.owners.find((o) => o.personId === personId);
          return `${a.accountNo} ${a.type === 'savings' ? 'Savings' : 'Checking'} (${own.ownershipType})`;
        });

    const roleOrder = { admin: 0, manager: 1, teller: 2, customer: 3 };
    const sortedUsers = [...seed.users].sort(
      (a, b) => roleOrder[a.role] - roleOrder[b.role] || a.email.localeCompare(b.email)
    );

    const lines = [];
    lines.push('# PakBank Demo Credentials');
    lines.push('');
    lines.push('All passwords below are **demo-only**. In the database every password is stored as a bcrypt hash -');
    lines.push('these plain values exist only for manual login during the demo.');
    lines.push('');
    lines.push(`Generated: ${new Date().toISOString().slice(0, 10)} · Database: \`${dbName}\` · ${sortedUsers.length} logins`);
    lines.push('');
    lines.push('## Quick reference by role');
    lines.push('');
    lines.push('| Role | Demo password | What they can access |');
    lines.push('|---|---|---|');
    lines.push('| Administrator | `Admin@2026` | Every branch, all users, audit logs, full CRUD |');
    lines.push('| Branch manager | `Manager@2026` | Own branch only: accounts, customers, staff, loan approvals |');
    lines.push('| Teller | `Teller@2026` | Own branch: deposits, withdrawals, transfers, account opening |');
    lines.push('| Customer | `Customer@2026` | Own accounts only: balances, statements, transfers, loans, profile |');
    lines.push('');
    lines.push('## All logins');
    lines.push('');
    lines.push('| # | Role | Name | Login | Password | Branch | Accounts / scope |');
    lines.push('|---|---|---|---|---|---|---|');

    sortedUsers.forEach((u, i) => {
      const p = personById.get(u.personId);
      const branch = u.branchId ? branchById.get(u.branchId) : null;
      const accounts = u.role === 'customer' ? accountRowsFor(u.personId) : [];
      const scope =
        u.role === 'admin'
          ? 'All branches'
          : u.role === 'customer'
            ? accounts.join(', ') || 'No accounts'
            : `${branch ? branch.name : ''} (branch ${u.branchId})`;
      lines.push(
        `| ${i + 1} | ${u.role} | ${p.fullName} | \`${u.email}\` | \`${u.password}\` | ${branch ? branch.address.city : 'Head Office'} | ${scope} |`
      );
    });

    lines.push('');
    lines.push('## Login tips');
    lines.push('');
    lines.push('- Administrator: `admin@pakbank.local` / `Admin@2026`');
    lines.push('- A manager, teller and customer login are listed above for every branch.');
    lines.push('- Customer logins see only their own accounts; the Accounts column shows the account numbers and types.');
    lines.push('- The same demo passwords are reused per role to keep manual testing simple.');

    fs.writeFileSync(path.join(ROOT, 'CREDENTIALS.md'), lines.join('\n') + '\n', 'utf8');
  }

  const counts = {
    people: seed.people.length,
    branches: seed.branches.length,
    employees: seed.employees.length,
    customers: seed.customers.length,
    accounts: seed.accounts.length,
    transactions: seed.transactions.length,
    loans: seed.loans.length,
    users: seed.users.length,
    beneficiaries: seed.beneficiaries.length,
    notifications: seed.notifications.length,
    auditLogs: seed.auditLogs.length,
  };

  await client.close();
  return counts;
}

module.exports = { seedDatabase };

if (require.main === module) {
  require('dotenv').config();
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const dbName = process.env.MONGODB_DB || 'pakbank';
  seedDatabase({ uri, dbName })
    .then((counts) => {
      console.log(`Seeded database "${dbName}" on ${uri}`);
      for (const [k, v] of Object.entries(counts)) console.log(`  ${k.padEnd(14)} ${v}`);
      console.log(`Wrote ${path.join(ROOT, 'CREDENTIALS.md')}`);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
