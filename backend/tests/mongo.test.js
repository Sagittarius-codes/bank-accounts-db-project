/**
 * Integration tests for the MongoDB banking API.
 *
 * Runs against a separate database (pakbank_test) that is reseeded first,
 * so the development data is never touched.
 *
 *   npm test
 */
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
process.env.MONGODB_DB = 'pakbank_test';
process.env.JWT_SECRET = 'integration-test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { seedDatabase } = require('../mongo/seed');
const { initMongo, closeMongo, getDb } = require('../mongo/db');
const app = require('../app');

let customerAgent;
let tellerAgent;
let managerAgent;
let adminAgent;

async function login(agent, email, password) {
  const res = await agent.post('/api/mongo/auth/login').send({ email, password });
  assert.equal(res.status, 200, `${email} should log in: ${res.text}`);
  return res.body.user;
}

before(async () => {
  await seedDatabase({ uri: process.env.MONGODB_URI, dbName: 'pakbank_test', writeCredentials: false });
  await initMongo();

  customerAgent = request.agent(app);
  tellerAgent = request.agent(app);
  managerAgent = request.agent(app);
  adminAgent = request.agent(app);

  await login(customerAgent, 'fatima.zahra@pakbankmail.pk', 'Customer@2026');
  await login(tellerAgent, 'teller.isb@pakbank.local', 'Teller@2026');
  await login(managerAgent, 'manager.isb@pakbank.local', 'Manager@2026');
  await login(adminAgent, 'admin@pakbank.local', 'Admin@2026');
});

after(async () => {
  await closeMongo();
});

test('rejects bad credentials and unauthenticated requests', async () => {
  const bad = await request(app)
    .post('/api/mongo/auth/login')
    .send({ email: 'admin@pakbank.local', password: 'wrong' });
  assert.equal(bad.status, 401);

  const anon = await request(app).get('/api/mongo/admin/overview');
  assert.equal(anon.status, 401);
});

test('role scoping: a customer cannot reach admin or manager endpoints', async () => {
  assert.equal((await customerAgent.get('/api/mongo/admin/overview')).status, 403);
  assert.equal((await customerAgent.get('/api/mongo/manager/overview')).status, 403);
  assert.equal((await managerAgent.get('/api/mongo/admin/overview')).status, 403);
});

test('customer sees only their own accounts', async () => {
  const res = await customerAgent.get('/api/mongo/me/accounts');
  assert.equal(res.status, 200);
  assert.ok(res.body.length >= 1);
  const me = (await customerAgent.get('/api/mongo/auth/me')).body.user;
  for (const account of res.body) {
    assert.ok(account.owners.some((o) => o.personId === me.personId), `account ${account.accountNo} is not owned by the customer`);
  }
});

test('customer cannot read another customer\'s account transactions', async () => {
  const res = await customerAgent.get('/api/mongo/me/accounts/1000/transactions');
  // Account 1000 is a joint account owned by other people; the caller is Fatima (person 2).
  const owners = (await getDb().collection('accounts').findOne({ accountNo: 1000 })).owners.map((o) => o.personId);
  const me = (await customerAgent.get('/api/mongo/auth/me')).body.user;
  assert.equal(res.status, owners.includes(me.personId) ? 200 : 404);
});

test('transfer moves money and records two ledger entries', async () => {
  const accounts = (await customerAgent.get('/api/mongo/me/accounts')).body;
  const from = accounts[0];
  const to = accounts.find((a) => a.accountNo !== from.accountNo);
  const before = await getDb().collection('accounts').findOne({ accountNo: from.accountNo });
  const beforeTo = await getDb().collection('accounts').findOne({ accountNo: to.accountNo });
  const txBefore = await getDb().collection('transactions').countDocuments({
    note: 'integration-test transfer',
  });

  const res = await customerAgent
    .post('/api/mongo/me/transfers')
    .send({ fromAccountNo: from.accountNo, toAccountNo: to.accountNo, amount: 500, note: 'integration-test transfer' });
  assert.equal(res.status, 201);
  assert.equal(res.body.from.balance, before.balance - 500);
  assert.equal(res.body.to.balance, beforeTo.balance + 500);
  assert.equal(await getDb().collection('transactions').countDocuments({ note: 'integration-test transfer' }), txBefore + 2);
});

test('transfer is rejected for insufficient funds and leaves balances unchanged', async () => {
  const accounts = (await customerAgent.get('/api/mongo/me/accounts')).body;
  const from = accounts[0];
  const snapshot = (await getDb().collection('accounts').findOne({ accountNo: from.accountNo })).balance;
  const res = await customerAgent
    .post('/api/mongo/me/transfers')
    .send({ fromAccountNo: from.accountNo, toAccountNo: accounts[1].accountNo, amount: 999999999 });
  assert.equal(res.status, 400);
  const after = (await getDb().collection('accounts').findOne({ accountNo: from.accountNo })).balance;
  assert.equal(after, snapshot);
});

test('teller is limited to their own branch', async () => {
  const me = (await tellerAgent.get('/api/mongo/auth/me')).body.user;
  const foreign = await getDb().collection('accounts').findOne({ branchId: { $ne: me.branchId } });
  const own = await getDb().collection('accounts').findOne({ branchId: me.branchId, status: 'active' });

  const denied = await tellerAgent.post('/api/mongo/teller/deposit').send({ accountNo: foreign.accountNo, amount: 100 });
  assert.equal(denied.status, 403);

  const ok = await tellerAgent.post('/api/mongo/teller/deposit').send({ accountNo: own.accountNo, amount: 100 });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.balance, own.balance + 100);
});

test('manager can approve a loan only in their branch and then disburse it', async () => {
  const me = (await managerAgent.get('/api/mongo/auth/me')).body.user;
  const pending = await getDb().collection('loans').findOne({ branchId: me.branchId, status: 'pending' });
  assert.ok(pending, 'seed should contain a pending loan at the manager branch');

  const otherBranch = await getDb().collection('loans').findOne({ branchId: { $ne: me.branchId }, status: 'pending' });
  if (otherBranch) {
    const denied = await managerAgent
      .post(`/api/mongo/manager/loans/${otherBranch.loanNo}/decision`)
      .send({ decision: 'approved' });
    assert.equal(denied.status, 403);
  }

  const approved = await managerAgent
    .post(`/api/mongo/manager/loans/${pending.loanNo}/decision`)
    .send({ decision: 'approved', remarks: 'integration test' });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.status, 'approved');

  const disbursed = await managerAgent.post(`/api/mongo/manager/loans/${pending.loanNo}/disburse`);
  assert.equal(disbursed.status, 200);
  assert.equal(disbursed.body.status, 'active');
});

test('admin can approve, disburse and reverse a loan disbursement', async () => {
  const pending = await getDb().collection('loans').findOne({ status: 'pending' });
  assert.ok(pending, 'seed should contain a pending loan');

  const approved = await adminAgent
    .post(`/api/mongo/admin/loans/${pending.loanNo}/decision`)
    .send({ decision: 'approved', remarks: 'admin integration test' });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.status, 'approved');

  const disbursed = await adminAgent.post(`/api/mongo/admin/loans/${pending.loanNo}/disburse`);
  assert.equal(disbursed.status, 200, disbursed.text);
  assert.equal(disbursed.body.status, 'active');

  const accountNo = disbursed.body.disbursedTo;
  assert.ok(accountNo, 'disbursement should record the credited account');
  const afterDisburse = await getDb().collection('accounts').findOne({ accountNo });

  const reversed = await adminAgent.post(`/api/mongo/admin/loans/${pending.loanNo}/reverse-disbursement`);
  assert.equal(reversed.status, 200, reversed.text);
  assert.equal(reversed.body.status, 'approved');

  const afterReverse = await getDb().collection('accounts').findOne({ accountNo });
  assert.equal(afterReverse.balance, afterDisburse.balance - pending.principal);

  const again = await adminAgent.post(`/api/mongo/admin/loans/${pending.loanNo}/reverse-disbursement`);
  assert.equal(again.status, 409);
});

test('admin can list users and change a role, but not demote themselves', async () => {
  const users = await adminAgent.get('/api/mongo/admin/users?limit=5');
  assert.equal(users.status, 200);
  assert.ok(users.body.total >= 20);

  const target = await getDb().collection('users').findOne({ role: 'customer' });
  const res = await adminAgent.patch(`/api/mongo/admin/users/${target._id}`).send({ active: false });
  assert.equal(res.status, 200);

  const self = (await adminAgent.get('/api/mongo/auth/me')).body.user;
  const adminDoc = await getDb().collection('users').findOne({ email: self.email });
  const denied = await adminAgent.patch(`/api/mongo/admin/users/${adminDoc._id}`).send({ role: 'customer' });
  assert.equal(denied.status, 400);
});

test('database validators reject invalid documents', async () => {
  const db = getDb();
  await assert.rejects(
    db.collection('accounts').insertOne({ accountNo: 99999, branchId: 1, type: 'savings', balance: -1, status: 'active', owners: [{ personId: 1, ownershipType: 'Primary' }], openedAt: new Date() }),
    /validation/i
  );
  await assert.rejects(
    db.collection('users').insertOne({ email: 'not-an-email', passwordHash: 'x'.repeat(30), role: 'customer', personId: 1, active: true }),
    /validation/i
  );
});

test('seed invariants hold', async () => {
  const db = getDb();
  assert.equal(await db.collection('branches').countDocuments(), 6);
  assert.ok((await db.collection('accounts').countDocuments()) >= 40);
  assert.ok((await db.collection('transactions').countDocuments()) >= 500);

  const withoutPrimary = await db
    .collection('accounts')
    .countDocuments({ owners: { $not: { $elemMatch: { ownershipType: 'Primary' } } } });
  assert.equal(withoutPrimary, 0, 'every account needs a Primary owner');

  const negative = await db.collection('accounts').countDocuments({ balance: { $lt: 0 } });
  assert.equal(negative, 0);

  // Overlapping specialisation: at least one person is both customer and employee
  const employeePersonIds = (await db.collection('employees').distinct('personId'));
  const overlapping = await db.collection('customers').countDocuments({ personId: { $in: employeePersonIds } });
  assert.ok(overlapping >= 1, 'expected at least one person with both roles');
});
