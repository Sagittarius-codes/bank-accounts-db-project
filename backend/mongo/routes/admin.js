const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const { HttpError, asyncHandler, pagination } = require('../http');
const { requireAuth, requireRole } = require('../auth');
const {
  branchViews,
  accountViews,
  loanViews,
  employeeViews,
  customerViews,
  transactionViews,
} = require('../views');
const { decideLoan, disburseLoan, reverseLoanDisbursement, setAccountStatus, openAccount, audit } = require('../services');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

// GET /admin/overview
router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const [branchRows, accountAgg, loanAgg, userAgg, customerCount, txnCount, recentAudit] =
      await Promise.all([
        db.collection('branches').find({}).sort({ branchId: 1 }).toArray(),
        db
          .collection('accounts')
          .aggregate([{ $group: { _id: '$branchId', accounts: { $sum: 1 }, balance: { $sum: '$balance' } } }])
          .toArray(),
        db
          .collection('loans')
          .aggregate([
            { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$principal' }, outstanding: { $sum: '$outstanding' } } },
          ])
          .toArray(),
        db.collection('users').aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]).toArray(),
        db.collection('customers').countDocuments(),
        db.collection('transactions').countDocuments(),
        db.collection('auditLogs').find({}).sort({ createdAt: -1 }).limit(6).toArray(),
      ]);

    const aggMap = new Map(accountAgg.map((a) => [a._id, a]));
    const branches = await branchViews(branchRows);

    res.json({
      stats: {
        branches: branchRows.length,
        accounts: accountAgg.reduce((s, a) => s + a.accounts, 0),
        totalBalance: accountAgg.reduce((s, a) => s + a.balance, 0),
        customers: customerCount,
        transactions: txnCount,
        loanOutstanding: loanAgg.reduce((s, l) => s + (l.outstanding || 0), 0),
        loanCount: loanAgg.reduce((s, l) => s + l.count, 0),
      },
      branches: branches.map((b) => ({
        ...b,
        accounts: aggMap.get(b.branchId)?.accounts || 0,
        totalBalance: aggMap.get(b.branchId)?.balance || 0,
      })),
      loansByStatus: loanAgg.map((l) => ({ status: l._id, count: l.count, amount: l.amount, outstanding: l.outstanding })),
      usersByRole: userAgg.map((u) => ({ role: u._id, count: u.count })),
      recentAudit: recentAudit.map((a) => ({ ...a, createdAt: a.createdAt })),
    });
  })
);

// GET /admin/branches
router.get(
  '/branches',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db.collection('branches').find({}).sort({ branchId: 1 }).toArray();
    res.json(await branchViews(rows));
  })
);

// POST /admin/branches
router.post(
  '/branches',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { branchCode, name, address, phone } = req.body || {};
    if (!branchCode || !name || !address?.city) {
      throw new HttpError(400, 'branchCode, name and address.city are required.');
    }
    if (!/^[A-Z]{3}-\d{2}$/.test(branchCode)) {
      throw new HttpError(400, 'branchCode must look like ISB-01 (three uppercase letters, dash, two digits).');
    }
    const last = await db.collection('branches').find({}).sort({ branchId: -1 }).limit(1).toArray();
    const branchId = (last[0]?.branchId || 0) + 1;
    const doc = {
      branchId,
      branchCode,
      name,
      address: {
        street: address.street || '',
        city: address.city,
        postalCode: address.postalCode || '',
      },
      phone: phone || '',
      managerEmployeeId: null,
      openedAt: new Date(),
    };
    await db.collection('branches').insertOne(doc);
    await audit(req, 'branch_create', `Created branch ${name}`, 'branch', branchId);
    res.status(201).json(doc);
  })
);

// GET /admin/employees
router.get(
  '/employees',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db.collection('employees').find({}).sort({ employeeNo: 1 }).toArray();
    res.json(await employeeViews(rows));
  })
);

// POST /admin/employees
router.post(
  '/employees',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { personId, branchId, jobTitle, role = 'teller', salary = 100000 } = req.body || {};
    if (!personId || !branchId || !jobTitle) throw new HttpError(400, 'personId, branchId and jobTitle are required.');
    if (!['manager', 'teller', 'loan_officer'].includes(role)) throw new HttpError(400, 'Invalid employee role.');

    const person = await db.collection('people').findOne({ personId: Number(personId) });
    if (!person) throw new HttpError(404, 'Person not found.');
    const branch = await db.collection('branches').findOne({ branchId: Number(branchId) });
    if (!branch) throw new HttpError(404, 'Branch not found.');

    const last = await db.collection('employees').find({}).sort({ employeeNo: -1 }).limit(1).toArray();
    const employeeNo = (last[0]?.employeeNo || 200) + 1;
    const doc = {
      employeeNo,
      personId: Number(personId),
      branchId: Number(branchId),
      jobTitle,
      role,
      hireDate: new Date(),
      salary: Number(salary),
      active: true,
      email: `${person.firstName}.${person.lastName}`.toLowerCase().replace(/[^a-z]+/g, '.') + '@pakbank.local',
    };
    await db.collection('employees').insertOne(doc);
    await audit(req, 'employee_create', `Created employee ${employeeNo}`, 'employee', employeeNo);
    res.status(201).json((await employeeViews([doc]))[0]);
  })
);

// GET /admin/customers?q&page&limit
router.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { page, limit, skip } = pagination(req, 12);
    const filter = {};
    if (req.query.q) {
      const q = String(req.query.q);
      const people = await db
        .collection('people')
        .find({ $or: [{ firstName: { $regex: q, $options: 'i' } }, { lastName: { $regex: q, $options: 'i' } }] })
        .project({ personId: 1 })
        .toArray();
      filter.$or = [
        { personId: { $in: people.map((p) => p.personId) } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }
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

// GET /admin/accounts?q&status&branchId&page
router.get(
  '/accounts',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { page, limit, skip } = pagination(req, 12);
    const filter = {};
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.branchId) filter.branchId = Number(req.query.branchId);
    if (req.query.type && req.query.type !== 'All') filter.type = req.query.type;
    if (req.query.q) {
      const q = String(req.query.q).trim();
      const people = await db
        .collection('people')
        .find({ $or: [{ firstName: { $regex: q, $options: 'i' } }, { lastName: { $regex: q, $options: 'i' } }] })
        .project({ personId: 1 })
        .toArray();
      filter.$or = [
        { accountNo: /^\d+$/.test(q) ? Number(q) : -1 },
        { 'owners.personId': { $in: people.map((p) => p.personId) } },
      ];
    }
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

// POST /admin/accounts - open an account at any branch
router.post(
  '/accounts',
  asyncHandler(async (req, res) => {
    const { customerNo, type, branchId, initialDeposit = 0 } = req.body || {};
    if (!customerNo || !type || !branchId) throw new HttpError(400, 'customerNo, type and branchId are required.');
    const doc = await openAccount({
      customerNo: Number(customerNo),
      type,
      branchId: Number(branchId),
      initialDeposit: Number(initialDeposit),
      initiator: { kind: 'employee', id: req.user.employeeNo, name: req.user.name },
    });
    await audit(req, 'account_open', `Opened account ${doc.accountNo}`, 'account', doc.accountNo);
    res.status(201).json((await accountViews([doc]))[0]);
  })
);

// PATCH /admin/accounts/:accountNo/status
router.patch(
  '/accounts/:accountNo/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    const updated = await setAccountStatus({ accountNo: Number(req.params.accountNo), status, req });
    res.json((await accountViews([updated]))[0]);
  })
);

// GET /admin/loans?status
router.get(
  '/loans',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const filter = {};
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    const rows = await db.collection('loans').find(filter).sort({ appliedAt: -1 }).toArray();
    res.json(await loanViews(rows));
  })
);

// POST /admin/loans/:loanNo/decision
router.post(
  '/loans/:loanNo/decision',
  asyncHandler(async (req, res) => {
    const { decision, remarks } = req.body || {};
    const loan = await decideLoan({ loanNo: Number(req.params.loanNo), decision, remarks, req });
    res.json((await loanViews([loan]))[0]);
  })
);

// POST /admin/loans/:loanNo/disburse
router.post(
  '/loans/:loanNo/disburse',
  asyncHandler(async (req, res) => {
    const loan = await disburseLoan({ loanNo: Number(req.params.loanNo), req });
    res.json((await loanViews([loan]))[0]);
  })
);

// POST /admin/loans/:loanNo/reverse-disbursement
router.post(
  '/loans/:loanNo/reverse-disbursement',
  asyncHandler(async (req, res) => {
    const loan = await reverseLoanDisbursement({ loanNo: Number(req.params.loanNo), req });
    res.json((await loanViews([loan]))[0]);
  })
);

// GET /admin/users?role&q&page
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { page, limit, skip } = pagination(req, 12);
    const filter = {};
    if (req.query.role && req.query.role !== 'All') filter.role = req.query.role;
    if (req.query.q) filter.email = { $regex: String(req.query.q), $options: 'i' };

    const [total, rows] = await Promise.all([
      db.collection('users').countDocuments(filter),
      db.collection('users').find(filter).sort({ role: 1, email: 1 }).skip(skip).limit(limit).toArray(),
    ]);
    const personIds = rows.map((u) => u.personId);
    const people = await db.collection('people').find({ personId: { $in: personIds } }).toArray();
    const pMap = new Map(people.map((p) => [p.personId, p]));

    res.json({
      items: rows.map((u) => ({
        id: String(u._id),
        email: u.email,
        role: u.role,
        personId: u.personId,
        name: pMap.get(u.personId) ? `${pMap.get(u.personId).firstName} ${pMap.get(u.personId).lastName}` : '',
        branchId: u.branchId ?? null,
        active: u.active,
        lastLoginAt: u.lastLoginAt,
      })),
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

// PATCH /admin/users/:id  { role?, active?, branchId? }
router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { role, active, branchId: newBranchId } = req.body || {};
    const set = {};
    if (role !== undefined) {
      if (!['admin', 'manager', 'teller', 'customer'].includes(role)) throw new HttpError(400, 'Invalid role.');
      set.role = role;
    }
    if (active !== undefined) set.active = Boolean(active);
    if (newBranchId !== undefined) set.branchId = newBranchId === null ? null : Number(newBranchId);

    // An administrator cannot demote or disable their own login.
    if (String(req.user.sub) === req.params.id && (role && role !== 'admin' || active === false)) {
      throw new HttpError(400, 'You cannot remove your own administrator access.');
    }
    if (!Object.keys(set).length) throw new HttpError(400, 'Nothing to update.');

    const result = await db.collection('users').updateOne({ _id: new ObjectId(req.params.id) }, { $set: set });
    if (!result.matchedCount) throw new HttpError(404, 'User not found.');
    await audit(req, 'user_update', `Updated user ${req.params.id}: ${JSON.stringify(set)}`, 'user', req.params.id);
    res.json({ ok: true, updated: set });
  })
);

// GET /admin/audit-logs?page&limit&role
router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { page, limit, skip } = pagination(req, 15);
    const filter = {};
    if (req.query.role && req.query.role !== 'All') filter.actorRole = req.query.role;
    const [total, rows] = await Promise.all([
      db.collection('auditLogs').countDocuments(filter),
      db.collection('auditLogs').find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    ]);
    res.json({ items: rows, total, page, limit, pageCount: Math.max(1, Math.ceil(total / limit)) });
  })
);

// GET /admin/transactions?page - global transaction monitor
router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { page, limit, skip } = pagination(req, 12);
    const filter = {};
    if (req.query.type && req.query.type !== 'All') filter.type = req.query.type;
    if (req.query.branchId) filter.branchId = Number(req.query.branchId);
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

module.exports = router;
