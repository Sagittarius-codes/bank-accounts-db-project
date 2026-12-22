const express = require('express');
const { getDb } = require('../db');
const { HttpError, asyncHandler, pagination } = require('../http');
const { requireAuth, requireRole } = require('../auth');
const { accountViews, transactionViews, loanViews, employeeViews, customerViews } = require('../views');
const { decideLoan, disburseLoan, setAccountStatus } = require('../services');

const router = express.Router();

function branchId(req) {
  if (!req.user.branchId) throw new HttpError(400, 'Your manager account is not linked to a branch.');
  return req.user.branchId;
}

// GET /manager/overview
router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const bid = branchId(req);

    const [branch, accounts, staff, pendingLoans, loanAgg, txnAgg, recent] = await Promise.all([
      db.collection('branches').findOne({ branchId: bid }),
      db.collection('accounts').find({ branchId: bid }).toArray(),
      db.collection('employees').find({ branchId: bid }).toArray(),
      db.collection('loans').find({ branchId: bid, status: 'pending' }).toArray(),
      db
        .collection('loans')
        .aggregate([
          { $match: { branchId: bid, status: { $in: ['active', 'approved'] } } },
          { $group: { _id: null, total: { $sum: '$outstanding' } } },
        ])
        .toArray(),
      db
        .collection('transactions')
        .aggregate([
          { $match: { branchId: bid } },
          { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        ])
        .toArray(),
      db.collection('transactions').find({ branchId: bid }).sort({ date: -1 }).limit(6).toArray(),
    ]);

    const ownerIds = [...new Set(accounts.flatMap((a) => a.owners.map((o) => o.personId)))];
    const customers = await db.collection('customers').countDocuments({ personId: { $in: ownerIds } });

    res.json({
      branch,
      stats: {
        accounts: accounts.length,
        activeAccounts: accounts.filter((a) => a.status === 'active').length,
        frozenAccounts: accounts.filter((a) => a.status === 'frozen').length,
        totalBalance: accounts.reduce((s, a) => s + Number(a.balance || 0), 0),
        customers,
        staff: staff.length,
        pendingLoans: pendingLoans.length,
        pendingLoanAmount: pendingLoans.reduce((s, l) => s + Number(l.principal || 0), 0),
        loanOutstanding: loanAgg[0]?.total || 0,
      },
      transactionMix: txnAgg.map((t) => ({ type: t._id, total: t.total, count: t.count })),
      recentTransactions: await transactionViews(recent),
      pendingLoans: await loanViews(pendingLoans),
    });
  })
);

// GET /manager/accounts?q&type&status&page&limit
router.get(
  '/accounts',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const bid = branchId(req);
    const filter = { branchId: bid };
    if (req.query.type && req.query.type !== 'All') filter.type = String(req.query.type).toLowerCase();
    if (req.query.status && req.query.status !== 'All') filter.status = String(req.query.status).toLowerCase();

    if (req.query.q) {
      const q = String(req.query.q).trim();
      const or = [];
      if (/^\d+$/.test(q)) or.push({ accountNo: Number(q) });
      const people = await db
        .collection('people')
        .find({ $or: [{ firstName: { $regex: q, $options: 'i' } }, { lastName: { $regex: q, $options: 'i' } }] })
        .project({ personId: 1 })
        .toArray();
      if (people.length) or.push({ 'owners.personId': { $in: people.map((p) => p.personId) } });
      filter.$or = or.length ? or : [{ accountNo: -1 }];
    }

    const { page, limit, skip } = pagination(req, 10);
    const [total, rows] = await Promise.all([
      db.collection('accounts').countDocuments(filter),
      db.collection('accounts').find(filter).sort({ accountNo: 1 }).skip(skip).limit(limit).toArray(),
    ]);

    res.json({
      items: await accountViews(rows),
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

// GET /manager/accounts/:accountNo
router.get(
  '/accounts/:accountNo',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const account = await db.collection('accounts').findOne({ accountNo: Number(req.params.accountNo) });
    if (!account || account.branchId !== branchId(req)) {
      throw new HttpError(404, 'Account not found at your branch.');
    }
    const txs = await db
      .collection('transactions')
      .find({ accountNo: account.accountNo })
      .sort({ date: -1 })
      .limit(15)
      .toArray();
    res.json({
      account: (await accountViews([account]))[0],
      recentTransactions: await transactionViews(txs),
    });
  })
);

// GET /manager/customers?q&page
router.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const bid = branchId(req);
    const accounts = await db.collection('accounts').find({ branchId: bid }).project({ 'owners.personId': 1 }).toArray();
    const personIds = [...new Set(accounts.flatMap((a) => a.owners.map((o) => o.personId)))];

    const filter = { personId: { $in: personIds } };
    if (req.query.q) {
      const q = String(req.query.q);
      const people = await db
        .collection('people')
        .find({ $or: [{ firstName: { $regex: q, $options: 'i' } }, { lastName: { $regex: q, $options: 'i' } }] })
        .project({ personId: 1 })
        .toArray();
      filter.personId = { $in: people.map((p) => p.personId) };
    }

    const { page, limit, skip } = pagination(req, 12);
    const [total, rows] = await Promise.all([
      db.collection('customers').countDocuments(filter),
      db.collection('customers').find(filter).sort({ customerNo: 1 }).skip(skip).limit(limit).toArray(),
    ]);

    res.json({
      items: await customerViews(rows),
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

// GET /manager/transactions?type&q&page
router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const filter = { branchId: branchId(req) };
    if (req.query.type && req.query.type !== 'All') filter.type = req.query.type;
    if (req.query.q) {
      const rx = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$or = [{ 'initiator.name': rx }, { note: rx }];
    }
    const { page, limit, skip } = pagination(req, 10);
    const [total, rows] = await Promise.all([
      db.collection('transactions').countDocuments(filter),
      db.collection('transactions').find(filter).sort({ date: -1 }).skip(skip).limit(limit).toArray(),
    ]);
    res.json({
      items: await transactionViews(rows),
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

// GET /manager/loans?status
router.get(
  '/loans',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const filter = { branchId: branchId(req) };
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    const rows = await db.collection('loans').find(filter).sort({ appliedAt: -1 }).toArray();
    res.json(await loanViews(rows));
  })
);

// POST /manager/loans/:loanNo/decision
router.post(
  '/loans/:loanNo/decision',
  asyncHandler(async (req, res) => {
    const { decision, remarks } = req.body || {};
    const loan = await decideLoan({ loanNo: Number(req.params.loanNo), decision, remarks, req });
    res.json((await loanViews([loan]))[0]);
  })
);

// POST /manager/loans/:loanNo/disburse
router.post(
  '/loans/:loanNo/disburse',
  asyncHandler(async (req, res) => {
    const loan = await disburseLoan({ loanNo: Number(req.params.loanNo), req });
    res.json((await loanViews([loan]))[0]);
  })
);

// GET /manager/staff
router.get(
  '/staff',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db.collection('employees').find({ branchId: branchId(req) }).sort({ employeeNo: 1 }).toArray();
    res.json(await employeeViews(rows));
  })
);

// POST /manager/accounts/:accountNo/freeze  { status: 'frozen' | 'active' }
router.post(
  '/accounts/:accountNo/freeze',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const account = await db.collection('accounts').findOne({ accountNo: Number(req.params.accountNo) });
    if (!account || account.branchId !== branchId(req)) {
      throw new HttpError(404, 'Account not found at your branch.');
    }
    const status = req.body?.status === 'active' ? 'active' : 'frozen';
    const updated = await setAccountStatus({ accountNo: account.accountNo, status, req });
    res.json((await accountViews([updated]))[0]);
  })
);

// GET /manager/reports
router.get(
  '/reports',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const bid = branchId(req);
    const [byType, byStatus, monthly] = await Promise.all([
      db
        .collection('accounts')
        .aggregate([
          { $match: { branchId: bid } },
          { $group: { _id: '$type', count: { $sum: 1 }, balance: { $sum: '$balance' } } },
        ])
        .toArray(),
      db
        .collection('accounts')
        .aggregate([{ $match: { branchId: bid } }, { $group: { _id: '$status', count: { $sum: 1 } } }])
        .toArray(),
      db
        .collection('transactions')
        .aggregate([
          { $match: { branchId: bid } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
              deposits: { $sum: { $cond: [{ $eq: ['$type', 'Deposit'] }, '$amount', 0] } },
              withdrawals: { $sum: { $cond: [{ $eq: ['$type', 'Withdrawal'] }, '$amount', 0] } },
              transfers: { $sum: { $cond: [{ $eq: ['$type', 'Transfer'] }, '$amount', 0] } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray(),
    ]);
    res.json({ byType, byStatus, monthly });
  })
);

module.exports = router;
