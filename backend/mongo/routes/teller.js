const express = require('express');
const { getDb } = require('../db');
const { HttpError, asyncHandler } = require('../http');
const { requireAuth, requireRole } = require('../auth');
const { deposit, withdraw, transfer, openAccount, audit } = require('../services');
const { accountViews, transactionViews } = require('../views');

const router = express.Router();

const branchId = (req) => {
  if (!req.user.branchId) throw new HttpError(400, 'Your teller account is not linked to a branch.');
  return req.user.branchId;
};

const initiator = (req) => ({ kind: 'employee', id: req.user.employeeNo, name: req.user.name });

async function branchAccount(db, req, accountNo) {
  const account = await db.collection('accounts').findOne({ accountNo: Number(accountNo) });
  if (!account) throw new HttpError(404, `Account ${accountNo} not found.`);
  if (account.branchId !== req.user.branchId) {
    throw new HttpError(403, 'This account belongs to another branch.');
  }
  return account;
}

// GET /teller/overview
router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const bid = branchId(req);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const [branch, accounts, today, recent] = await Promise.all([
      db.collection('branches').findOne({ branchId: bid }),
      db.collection('accounts').find({ branchId: bid }).toArray(),
      db
        .collection('transactions')
        .aggregate([
          { $match: { branchId: bid, date: { $gte: startOfDay } } },
          { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        ])
        .toArray(),
      db.collection('transactions').find({ branchId: bid }).sort({ date: -1 }).limit(6).toArray(),
    ]);

    res.json({
      branch,
      stats: {
        accounts: accounts.length,
        totalBalance: accounts.reduce((s, a) => s + Number(a.balance || 0), 0),
        activeAccounts: accounts.filter((a) => a.status === 'active').length,
        todayCount: today.reduce((s, t) => s + t.count, 0),
      },
      todayMix: today.map((t) => ({ type: t._id, total: t.total, count: t.count })),
      recentTransactions: await transactionViews(recent),
    });
  })
);

// GET /teller/customers?q
router.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim();
    const peopleFilter = q
      ? {
          $or: [
            { firstName: { $regex: q, $options: 'i' } },
            { lastName: { $regex: q, $options: 'i' } },
          ],
        }
      : {};
    const people = await db.collection('people').find(peopleFilter).limit(200).toArray();
    const personIds = people.map((p) => p.personId);
    const customers = await db
      .collection('customers')
      .find({ personId: { $in: personIds } })
      .limit(40)
      .toArray();

    const byId = new Map(people.map((p) => [p.personId, p]));
    res.json(
      customers.map((c) => ({
        ...c,
        name: byId.get(c.personId) ? `${byId.get(c.personId).firstName} ${byId.get(c.personId).lastName}` : '',
      }))
    );
  })
);

// GET /teller/accounts/:accountNo
router.get(
  '/accounts/:accountNo',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const account = await branchAccount(db, req, req.params.accountNo);
    res.json((await accountViews([account]))[0]);
  })
);

// POST /teller/deposit { accountNo, amount, note }
router.post(
  '/deposit',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { accountNo, amount, note } = req.body || {};
    if (!accountNo || !amount) throw new HttpError(400, 'accountNo and amount are required.');
    await branchAccount(db, req, accountNo);
    const updated = await deposit({
      accountNo: Number(accountNo),
      amount: Number(amount),
      initiator: initiator(req),
      channel: 'Teller',
      note: note || null,
    });
    await audit(req, 'deposit', `Deposited ${amount} to ${accountNo}`, 'account', accountNo);
    res.status(201).json((await accountViews([updated]))[0]);
  })
);

// POST /teller/withdraw { accountNo, amount, note }
router.post(
  '/withdraw',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { accountNo, amount, note } = req.body || {};
    if (!accountNo || !amount) throw new HttpError(400, 'accountNo and amount are required.');
    await branchAccount(db, req, accountNo);
    const updated = await withdraw({
      accountNo: Number(accountNo),
      amount: Number(amount),
      initiator: initiator(req),
      channel: 'Teller',
      note: note || null,
    });
    await audit(req, 'withdrawal', `Withdrew ${amount} from ${accountNo}`, 'account', accountNo);
    res.status(201).json((await accountViews([updated]))[0]);
  })
);

// POST /teller/transfer { fromAccountNo, toAccountNo, amount, note }
router.post(
  '/transfer',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { fromAccountNo, toAccountNo, amount, note } = req.body || {};
    if (!fromAccountNo || !toAccountNo || !amount) {
      throw new HttpError(400, 'fromAccountNo, toAccountNo and amount are required.');
    }
    await branchAccount(db, req, fromAccountNo);
    const result = await transfer({
      fromAccountNo: Number(fromAccountNo),
      toAccountNo: Number(toAccountNo),
      amount: Number(amount),
      initiator: initiator(req),
      channel: 'Teller',
      note: note || null,
    });
    await audit(req, 'transfer', `Transferred ${amount} from ${fromAccountNo} to ${toAccountNo}`, 'account', fromAccountNo);
    const [fromView, toView] = await Promise.all([accountViews([result.from]), accountViews([result.to])]);
    res.status(201).json({ from: fromView[0], to: toView[0] });
  })
);

// POST /teller/accounts { customerNo, type, initialDeposit, extraOwnerPersonId }
router.post(
  '/accounts',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { customerNo, type, initialDeposit = 0, extraOwnerPersonId = null } = req.body || {};
    if (!customerNo || !type) throw new HttpError(400, 'customerNo and type are required.');
    const doc = await openAccount({
      customerNo: Number(customerNo),
      type,
      branchId: branchId(req),
      initialDeposit: Number(initialDeposit),
      initiator: initiator(req),
      extraOwnerPersonId,
    });
    await audit(req, 'account_open', `Opened account ${doc.accountNo}`, 'account', doc.accountNo);
    res.status(201).json((await accountViews([doc]))[0]);
  })
);

module.exports = router;
