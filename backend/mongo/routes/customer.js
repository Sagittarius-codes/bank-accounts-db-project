const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const { HttpError, asyncHandler, pagination } = require('../http');
const { requireAuth, requireRole } = require('../auth');
const { accountViews, transactionViews, loanViews } = require('../views');
const { transfer, applyLoan, payLoan, audit } = require('../services');

const router = express.Router();

const myAccountFilter = (personId) => ({ 'owners.personId': personId });

async function ownedAccount(db, personId, accountNo) {
  const account = await db.collection('accounts').findOne({ accountNo: Number(accountNo) });
  if (!account || !account.owners.some((o) => o.personId === personId)) {
    throw new HttpError(404, `Account ${accountNo} was not found for this customer.`);
  }
  return account;
}

// GET /me/summary - customer dashboard
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const personId = req.user.personId;
    const accounts = await db
      .collection('accounts')
      .find(myAccountFilter(personId))
      .sort({ accountNo: 1 })
      .toArray();
    const accountNoList = accounts.map((a) => a.accountNo);
    const [accountList, recent, loans, unread, customer] = await Promise.all([
      accountViews(accounts),
      db
        .collection('transactions')
        .find({ accountNo: { $in: accountNoList } })
        .sort({ date: -1 })
        .limit(8)
        .toArray(),
      db.collection('loans').find({ personId }).sort({ appliedAt: -1 }).toArray(),
      db.collection('notifications').countDocuments({ userId: new ObjectId(req.user.sub), read: false }),
      db.collection('customers').findOne({ personId }),
    ]);

    res.json({
      name: req.user.name,
      customerNo: customer?.customerNo || null,
      accounts: accountList,
      totalBalance: accounts.reduce((s, a) => s + Number(a.balance || 0), 0),
      savingsCount: accounts.filter((a) => a.type === 'savings').length,
      checkingCount: accounts.filter((a) => a.type === 'checking').length,
      recentTransactions: await transactionViews(recent),
      loans: await loanViews(loans),
      unreadNotifications: unread,
    });
  })
);

// GET /me/accounts
router.get(
  '/accounts',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const accounts = await db
      .collection('accounts')
      .find(myAccountFilter(req.user.personId))
      .sort({ accountNo: 1 })
      .toArray();
    res.json(await accountViews(accounts));
  })
);

// GET /me/accounts/:accountNo/transactions
router.get(
  '/accounts/:accountNo/transactions',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const account = await ownedAccount(db, req.user.personId, req.params.accountNo);
    const { page, limit, skip } = pagination(req, 10);
    const filter = { accountNo: account.accountNo };

    if (req.query.type && req.query.type !== 'All') filter.type = req.query.type;
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) filter.date.$gte = new Date(req.query.from);
      if (req.query.to) filter.date.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
    }
    if (req.query.q) {
      const rx = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$or = [{ note: rx }, { 'initiator.name': rx }];
    }

    const [total, items] = await Promise.all([
      db.collection('transactions').countDocuments(filter),
      db
        .collection('transactions')
        .find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    res.json({
      account: (await accountViews([account]))[0],
      items: await transactionViews(items),
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

// GET /me/accounts/:accountNo/statement.csv
router.get(
  '/accounts/:accountNo/statement.csv',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const account = await ownedAccount(db, req.user.personId, req.params.accountNo);
    const txs = await db
      .collection('transactions')
      .find({ accountNo: account.accountNo })
      .sort({ date: 1 })
      .toArray();

    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['Transaction No,Date,Type,Amount,Channel,Initiator,Balance After'];
    for (const t of txs) {
      lines.push(
        [t.transactionNo, new Date(t.date).toISOString().slice(0, 10), t.type, t.amount, t.channel, t.initiator?.name, t.balanceAfter]
          .map(esc)
          .join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="statement-${account.accountNo}.csv"`);
    res.send(lines.join('\n'));
  })
);

// POST /me/transfers
router.post(
  '/transfers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { fromAccountNo, toAccountNo, amount, note } = req.body || {};
    if (!fromAccountNo || !toAccountNo || !amount) {
      throw new HttpError(400, 'fromAccountNo, toAccountNo and amount are required.');
    }
    const from = await ownedAccount(db, req.user.personId, fromAccountNo);

    const result = await transfer({
      fromAccountNo: from.accountNo,
      toAccountNo: Number(toAccountNo),
      amount: Number(amount),
      initiator: { kind: 'customer', id: req.user.customerNo, name: req.user.name },
      channel: 'Online',
      note: note || null,
    });
    await audit(req, 'transfer', `Transferred ${amount} from ${from.accountNo} to ${toAccountNo}`, 'account', from.accountNo);

    const [fromView, toView] = await Promise.all([
      accountViews([result.from]),
      accountViews([result.to]),
    ]);
    res.status(201).json({ ok: true, from: fromView[0], to: toView[0] });
  })
);

// Beneficiaries
router.get(
  '/beneficiaries',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db
      .collection('beneficiaries')
      .find({ customerNo: req.user.customerNo })
      .sort({ beneficiaryId: 1 })
      .toArray();
    res.json(rows);
  })
);

router.post(
  '/beneficiaries',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { name, bankName = 'PakBank', accountNo, nickname = '' } = req.body || {};
    if (!name || !accountNo) throw new HttpError(400, 'name and accountNo are required.');
    const doc = {
      beneficiaryId: Date.now() % 1000000,
      customerNo: req.user.customerNo,
      name,
      bankName,
      accountNo: String(accountNo),
      nickname,
      createdAt: new Date(),
    };
    await db.collection('beneficiaries').insertOne(doc);
    res.status(201).json(doc);
  })
);

router.delete(
  '/beneficiaries/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const result = await db
      .collection('beneficiaries')
      .deleteOne({ beneficiaryId: id, customerNo: req.user.customerNo });
    if (!result.deletedCount) throw new HttpError(404, 'Beneficiary not found.');
    res.json({ ok: true });
  })
);

// Loans
router.get(
  '/loans',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const loans = await db.collection('loans').find({ personId: req.user.personId }).sort({ appliedAt: -1 }).toArray();
    res.json(await loanViews(loans));
  })
);

router.post(
  '/loans',
  asyncHandler(async (req, res) => {
    const { principal, termMonths = 36, purpose = 'Personal' } = req.body || {};
    if (!principal) throw new HttpError(400, 'principal is required.');
    const loan = await applyLoan({
      customerNo: req.user.customerNo,
      principal: Number(principal),
      termMonths: Number(termMonths),
      purpose,
    });
    const db = getDb();
    await audit(req, 'loan_application', `Applied for loan ${loan.loanNo}`, 'loan', loan.loanNo);
    res.status(201).json((await loanViews([loan]))[0]);
  })
);

router.post(
  '/loans/:loanNo/pay',
  asyncHandler(async (req, res) => {
    const { amount } = req.body || {};
    if (!amount) throw new HttpError(400, 'amount is required.');
    const loan = await payLoan({ loanNo: Number(req.params.loanNo), amount: Number(amount), req });
    res.json((await loanViews([loan]))[0]);
  })
);

// Profile
router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const [person, customer] = await Promise.all([
      db.collection('people').findOne({ personId: req.user.personId }),
      db.collection('customers').findOne({ personId: req.user.personId }),
    ]);
    res.json({ person, customer });
  })
);

router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { email, address, occupation } = req.body || {};
    const set = {};
    if (email) set.email = String(email).toLowerCase().trim();
    if (address) set.address = address;
    if (occupation) set.occupation = occupation;
    if (!Object.keys(set).length) throw new HttpError(400, 'Nothing to update.');
    try {
      await db.collection('customers').updateOne({ personId: req.user.personId }, { $set: set });
    } catch (err) {
      if (err.code === 11000) throw new HttpError(409, 'That e-mail address is already in use.');
      throw err;
    }
    res.json(await db.collection('customers').findOne({ personId: req.user.personId }));
  })
);

router.post(
  '/phones',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { number, type = 'Mobile' } = req.body || {};
    if (!number) throw new HttpError(400, 'number is required.');
    if (!['Mobile', 'Home', 'Work'].includes(type)) throw new HttpError(400, 'Invalid phone type.');
    await db
      .collection('customers')
      .updateOne({ personId: req.user.personId }, { $push: { phones: { number, type, primary: false } } });
    res.status(201).json(await db.collection('customers').findOne({ personId: req.user.personId }));
  })
);

router.delete(
  '/phones/:number',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db
      .collection('customers')
      .updateOne({ personId: req.user.personId }, { $pull: { phones: { number: req.params.number } } });
    res.json(await db.collection('customers').findOne({ personId: req.user.personId }));
  })
);

// Notifications
router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db
      .collection('notifications')
      .find({ userId: new ObjectId(req.user.sub) })
      .sort({ createdAt: -1 })
      .limit(30)
      .toArray();
    res.json(rows);
  })
);

router.patch(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db
      .collection('notifications')
      .updateMany({ userId: new ObjectId(req.user.sub), read: false }, { $set: { read: true } });
    res.json({ ok: true });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const result = await db.collection('notifications').updateOne(
      { _id: new ObjectId(req.params.id), userId: new ObjectId(req.user.sub) },
      { $set: { read: true } }
    );
    if (!result.matchedCount) throw new HttpError(404, 'Notification not found.');
    res.json({ ok: true });
  })
);

module.exports = router;
