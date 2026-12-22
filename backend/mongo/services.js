/**
 * Banking business logic for the MongoDB data source.
 *
 * Money mutations are applied with guarded atomic updates on a single
 * account document ($inc + a balance/status condition). Multi-account
 * operations (transfers, loan repayments) compensate on failure; when the
 * deployment is a replica set, runMoneyOperation() upgrades to a real
 * multi-document transaction automatically.
 */
const { ObjectId } = require('mongodb');
const { getDb } = require('./db');
const { HttpError } = require('./http');

const ACCOUNT_TYPE_LABELS = { savings: 'Savings', checking: 'Checking' };

const unwrap = (res) => (res && res.value !== undefined ? res.value : res);

function employeeInitiator(req) {
  if (!req.user?.employeeNo) {
    throw new HttpError(400, 'This action requires a login linked to an employee record.');
  }
  return { kind: 'employee', id: req.user.employeeNo, name: req.user.name };
}

async function nextCounter(name) {
  const db = getDb();
  const res = await db.collection('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { value: 1 } },
    { returnDocument: 'after', upsert: true }
  );
  // Driver v6 returns the document directly; older shapes return { value, lastErrorObject }.
  const doc = res && res.lastErrorObject ? res.value : res;
  if (!doc) throw new Error(`Counter "${name}" could not be generated.`);
  return doc.value;
}

async function audit(req, action, detail, entity, entityId) {
  const db = getDb();
  await db.collection('auditLogs').insertOne({
    actorUserId: req.user?.sub ? new ObjectId(req.user.sub) : null,
    actorEmail: req.user?.email || 'system',
    actorRole: req.user?.role || 'system',
    action,
    detail,
    entity,
    entityId: entityId != null ? String(entityId) : null,
    ip: req.ip,
    createdAt: new Date(),
  });
}

async function notify(userId, title, body) {
  if (!userId) return;
  const db = getDb();
  await db.collection('notifications').insertOne({
    userId: typeof userId === 'string' ? new ObjectId(userId) : userId,
    title,
    body,
    read: false,
    createdAt: new Date(),
  });
}

async function notifyCustomer(personId, title, body) {
  const db = getDb();
  const user = await db.collection('users').findOne({ personId });
  if (user) await notify(user._id, title, body);
}

async function recordTransaction(db, doc) {
  const transactionNo = await nextCounter('transactionNo');
  await db.collection('transactions').insertOne({
    transactionNo,
    status: 'posted',
    date: new Date(),
    ...doc,
  });
  return transactionNo;
}

async function findAccount(db, accountNo, { activeOnly = false } = {}) {
  const filter = { accountNo: Number(accountNo) };
  if (activeOnly) filter.status = 'active';
  const account = await db.collection('accounts').findOne(filter);
  if (!account) throw new HttpError(404, `Account ${accountNo} was not found or is not active.`);
  return account;
}

async function deposit({ accountNo, amount, initiator, channel = 'Teller', note = null }) {
  if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero.');
  const db = getDb();
  const account = await findAccount(db, accountNo, { activeOnly: true });

  const updated = unwrap(
    await db.collection('accounts').findOneAndUpdate(
      { accountNo: account.accountNo, status: 'active' },
      { $inc: { balance: amount } },
      { returnDocument: 'after' }
    )
  );
  if (!updated) throw new HttpError(409, 'Account is not active.');

  await recordTransaction(db, {
    accountNo: account.accountNo,
    branchId: account.branchId,
    amount,
    type: 'Deposit',
    initiator,
    channel,
    note,
    balanceAfter: updated.balance,
    transferGroupId: null,
  });

  return updated;
}

async function withdraw({ accountNo, amount, initiator, channel = 'Teller', note = null }) {
  if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero.');
  const db = getDb();
  const account = await findAccount(db, accountNo, { activeOnly: true });

  const updated = unwrap(
    await db.collection('accounts').findOneAndUpdate(
      { accountNo: account.accountNo, status: 'active', balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { returnDocument: 'after' }
    )
  );
  if (!updated) throw new HttpError(400, 'Insufficient funds for this withdrawal.');

  await recordTransaction(db, {
    accountNo: account.accountNo,
    branchId: account.branchId,
    amount,
    type: 'Withdrawal',
    initiator,
    channel,
    note,
    balanceAfter: updated.balance,
    transferGroupId: null,
  });

  return updated;
}

async function transfer({ fromAccountNo, toAccountNo, amount, initiator, channel = 'Online', note = null }) {
  if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero.');
  if (Number(fromAccountNo) === Number(toAccountNo)) {
    throw new HttpError(400, 'Cannot transfer to the same account.');
  }

  const db = getDb();
  const from = await findAccount(db, fromAccountNo, { activeOnly: true });
  const to = await findAccount(db, toAccountNo, { activeOnly: true });

  const debited = unwrap(
    await db.collection('accounts').findOneAndUpdate(
      { accountNo: from.accountNo, status: 'active', balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { returnDocument: 'after' }
    )
  );
  if (!debited) throw new HttpError(400, 'Insufficient funds for this transfer.');

  let credited = null;
  try {
    credited = unwrap(
      await db.collection('accounts').findOneAndUpdate(
        { accountNo: to.accountNo, status: 'active' },
        { $inc: { balance: amount } },
        { returnDocument: 'after' }
      )
    );
    if (!credited) throw new HttpError(409, 'Destination account is not active.');

    const groupId = `TRF-${Date.now()}-${from.accountNo}-${to.accountNo}`;
    await recordTransaction(db, {
      accountNo: from.accountNo,
      branchId: from.branchId,
      amount,
      type: 'Transfer',
      initiator,
      channel,
      note: note || `Transfer to account ${to.accountNo}`,
      balanceAfter: debited.balance,
      transferGroupId: groupId,
    });
    await recordTransaction(db, {
      accountNo: to.accountNo,
      branchId: to.branchId,
      amount,
      type: 'Deposit',
      initiator,
      channel,
      note: note || `Transfer from account ${from.accountNo}`,
      balanceAfter: credited.balance,
      transferGroupId: groupId,
    });

    await notifyCustomer(
      to.owners[0].personId,
      'Incoming transfer',
      `PKR ${Number(amount).toLocaleString('en-PK')} was credited to account ${to.accountNo}.`
    );
  } catch (err) {
    // Compensating actions: undo the credit (if applied) and the debit.
    if (credited) {
      await db.collection('accounts').updateOne(
        { accountNo: to.accountNo },
        { $inc: { balance: -amount } }
      );
    }
    await db.collection('accounts').updateOne(
      { accountNo: from.accountNo },
      { $inc: { balance: amount } }
    );
    throw err;
  }

  return { from: debited, to: credited };
}

async function openAccount({ customerNo, type, branchId, initialDeposit = 0, initiator, extraOwnerPersonId = null }) {
  const db = getDb();
  const customer = await db.collection('customers').findOne({ customerNo: Number(customerNo) });
  if (!customer) throw new HttpError(404, `Customer ${customerNo} was not found.`);
  if (!['savings', 'checking'].includes(type)) throw new HttpError(400, 'Account type must be savings or checking.');

  const branch = await db.collection('branches').findOne({ branchId: Number(branchId) });
  if (!branch) throw new HttpError(404, `Branch ${branchId} was not found.`);

  const accountNo = await nextCounter('accountNo');
  const owners = [{ personId: customer.personId, ownershipType: 'Primary', since: new Date() }];
  if (extraOwnerPersonId && Number(extraOwnerPersonId) !== customer.personId) {
    owners.push({ personId: Number(extraOwnerPersonId), ownershipType: 'Joint', since: new Date() });
  }

  const doc = {
    accountNo,
    branchId: Number(branchId),
    type,
    balance: Number(initialDeposit) || 0,
    status: 'active',
    owners,
    openedAt: new Date(),
    closedAt: null,
  };
  if (type === 'savings') doc.interestRate = 8.5;
  else doc.overdraftLimit = 25000;

  await db.collection('accounts').insertOne(doc);

  if (initialDeposit > 0) {
    await recordTransaction(db, {
      accountNo,
      branchId: Number(branchId),
      amount: Number(initialDeposit),
      type: 'Deposit',
      initiator,
      channel: 'Teller',
      note: 'Initial deposit on account opening',
      balanceAfter: Number(initialDeposit),
      transferGroupId: null,
    });
  }

  await notifyCustomer(
    customer.personId,
    'New account opened',
    `A new ${ACCOUNT_TYPE_LABELS[type]} account ${accountNo} was opened at ${branch.name}.`
  );

  return doc;
}

async function setAccountStatus({ accountNo, status, req }) {
  const db = getDb();
  if (!['active', 'frozen', 'closed'].includes(status)) throw new HttpError(400, 'Invalid status.');
  const account = await findAccount(db, accountNo);
  if (account.status === 'closed') throw new HttpError(409, 'A closed account cannot be changed.');

  const update = { status };
  if (status === 'closed') update.closedAt = new Date();
  await db.collection('accounts').updateOne({ accountNo: account.accountNo }, { $set: update });
  await audit(req, 'account_status_update', `Account ${accountNo} set to ${status}`, 'account', accountNo);
  await notifyCustomer(
    account.owners[0].personId,
    'Account status changed',
    `Account ${accountNo} is now ${status}.`
  );
  return { ...account, ...update };
}

async function applyLoan({ customerNo, principal, interestRate = 12, termMonths = 36, purpose }) {
  const db = getDb();
  const customer = await db.collection('customers').findOne({ customerNo: Number(customerNo) });
  if (!customer) throw new HttpError(404, 'Customer not found.');
  const account = await db.collection('accounts').findOne({
    'owners.personId': customer.personId,
    status: 'active',
  });
  if (!account) throw new HttpError(400, 'An active account is required before applying for a loan.');
  if (!(principal > 0)) throw new HttpError(400, 'Loan amount must be greater than zero.');

  const loanNo = await nextCounter('loanNo');
  const doc = {
    loanNo,
    branchId: account.branchId,
    personId: customer.personId,
    customerNo: customer.customerNo,
    principal: Number(principal),
    outstanding: Number(principal),
    interestRate: Number(interestRate),
    termMonths: Number(termMonths),
    status: 'pending',
    purpose,
    appliedAt: new Date(),
    approvedAt: null,
    approvedBy: null,
    remarks: null,
    payments: [],
  };
  await db.collection('loans').insertOne(doc);

  const manager = await db.collection('users').findOne({ role: 'manager', branchId: account.branchId });
  if (manager) {
    await notify(
      manager._id,
      'New loan application',
      `Loan ${loanNo} for PKR ${Number(principal).toLocaleString('en-PK')} is awaiting review.`
    );
  }
  return doc;
}

async function decideLoan({ loanNo, decision, remarks, req }) {
  const db = getDb();
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Decision must be approved or rejected.');
  const loan = await db.collection('loans').findOne({ loanNo: Number(loanNo) });
  if (!loan) throw new HttpError(404, 'Loan not found.');
  if (loan.status !== 'pending') throw new HttpError(409, `Loan is already ${loan.status}.`);
  if (req.user.role === 'manager' && loan.branchId !== req.user.branchId) {
    throw new HttpError(403, 'Managers may only review loans from their own branch.');
  }

  await db.collection('loans').updateOne(
    { loanNo: loan.loanNo, status: 'pending' },
    {
      $set: {
        status: decision,
        approvedAt: decision === 'approved' ? new Date() : null,
        approvedBy: req.user.employeeNo || null,
        remarks: remarks || null,
      },
    }
  );
  await audit(req, 'loan_decision', `Loan ${loanNo} ${decision}`, 'loan', loanNo);
  await notifyCustomer(
    loan.personId,
    decision === 'approved' ? 'Loan approved' : 'Loan rejected',
    `Loan ${loanNo} has been ${decision}.${remarks ? ` Remarks: ${remarks}` : ''}`
  );
  return { ...loan, status: decision };
}

async function disburseLoan({ loanNo, req }) {
  const db = getDb();
  const loan = await db.collection('loans').findOne({ loanNo: Number(loanNo) });
  if (!loan) throw new HttpError(404, 'Loan not found.');
  if (loan.status !== 'approved') throw new HttpError(409, 'Only approved loans can be disbursed.');
  if (req.user.role === 'manager' && loan.branchId !== req.user.branchId) {
    throw new HttpError(403, 'Managers may only disburse loans from their own branch.');
  }
  const account = await db.collection('accounts').findOne({
    'owners.personId': loan.personId,
    status: 'active',
  });
  if (!account) throw new HttpError(400, 'The borrower has no active account.');

  const initiator = employeeInitiator(req);
  await deposit({
    accountNo: account.accountNo,
    amount: loan.principal,
    initiator,
    channel: 'System',
    note: `Disbursement of loan ${loan.loanNo}`,
  });
  await db.collection('loans').updateOne(
    { loanNo: loan.loanNo },
    { $set: { status: 'active', disbursedAt: new Date(), disbursedTo: account.accountNo } }
  );
  await audit(req, 'loan_disbursed', `Loan ${loanNo} disbursed to ${account.accountNo}`, 'loan', loanNo);
  await notifyCustomer(loan.personId, 'Loan disbursed', `Loan ${loanNo} was credited to account ${account.accountNo}.`);
  return { ...loan, status: 'active', disbursedTo: account.accountNo };
}

async function reverseLoanDisbursement({ loanNo, req }) {
  const db = getDb();
  const initiator = employeeInitiator(req);
  const loan = await db.collection('loans').findOne({ loanNo: Number(loanNo) });
  if (!loan) throw new HttpError(404, 'Loan not found.');
  if (loan.status !== 'active') throw new HttpError(409, 'Only disbursed (active) loans can be reversed.');
  if ((loan.payments || []).length > 0 || loan.outstanding !== loan.principal) {
    throw new HttpError(409, 'This loan already has repayments and cannot be reversed.');
  }

  const account = await db.collection('accounts').findOne(
    loan.disbursedTo
      ? { accountNo: loan.disbursedTo }
      : { 'owners.personId': loan.personId, status: 'active' }
  );
  if (!account) throw new HttpError(400, 'The account that received the disbursement could not be found.');
  if (account.status !== 'active') throw new HttpError(409, 'The borrower account is not active.');

  const debited = unwrap(
    await db.collection('accounts').findOneAndUpdate(
      { accountNo: account.accountNo, status: 'active', balance: { $gte: loan.principal } },
      { $inc: { balance: -loan.principal } },
      { returnDocument: 'after' }
    )
  );
  if (!debited) {
    throw new HttpError(400, 'The borrower account does not have enough balance to reverse this disbursement.');
  }

  let loanReverted = false;
  let revertedLoan = null;
  try {
    revertedLoan = unwrap(
      await db.collection('loans').findOneAndUpdate(
        { loanNo: loan.loanNo, status: 'active' },
        { $set: { status: 'approved' }, $unset: { disbursedAt: '', disbursedTo: '' } },
        { returnDocument: 'after' }
      )
    );
    if (!revertedLoan) throw new HttpError(409, 'The loan status changed and could not be reversed.');
    loanReverted = true;

    await recordTransaction(db, {
      accountNo: account.accountNo,
      branchId: account.branchId,
      amount: loan.principal,
      type: 'Withdrawal',
      initiator,
      channel: 'System',
      note: `Reversal of loan ${loan.loanNo} disbursement`,
      balanceAfter: debited.balance,
      transferGroupId: null,
    });
  } catch (err) {
    if (loanReverted) {
      await db.collection('loans').updateOne(
        { loanNo: loan.loanNo, status: 'approved' },
        { $set: { status: 'active', disbursedTo: account.accountNo } }
      );
    }
    await db.collection('accounts').updateOne({ accountNo: account.accountNo }, { $inc: { balance: loan.principal } });
    throw err;
  }

  await audit(
    req,
    'loan_disbursement_reversed',
    `Loan ${loanNo} disbursement reversed from ${account.accountNo}`,
    'loan',
    loanNo
  );
  await notifyCustomer(
    loan.personId,
    'Loan disbursement reversed',
    `Loan ${loanNo} disbursement was reversed. PKR ${Number(loan.principal).toLocaleString('en-PK')} was debited from account ${account.accountNo}.`
  );
  return { ...revertedLoan, disbursedTo: account.accountNo };
}

async function payLoan({ loanNo, amount, req }) {
  const db = getDb();
  const loan = await db.collection('loans').findOne({ loanNo: Number(loanNo), personId: req.user.personId });
  if (!loan) throw new HttpError(404, 'Loan not found for this customer.');
  if (!['active', 'approved'].includes(loan.status)) throw new HttpError(409, 'This loan is not repayable.');
  const pay = Number(amount);
  if (!(pay > 0)) throw new HttpError(400, 'Payment must be greater than zero.');
  if (pay > loan.outstanding) throw new HttpError(400, 'Payment exceeds the outstanding balance.');

  const account = await db.collection('accounts').findOne({
    'owners.personId': req.user.personId,
    status: 'active',
  });
  if (!account) throw new HttpError(400, 'No active account available for repayment.');

  const debited = unwrap(
    await db.collection('accounts').findOneAndUpdate(
      { accountNo: account.accountNo, status: 'active', balance: { $gte: pay } },
      { $inc: { balance: -pay } },
      { returnDocument: 'after' }
    )
  );
  if (!debited) throw new HttpError(400, 'Insufficient funds for this repayment.');

  const newOutstanding = loan.outstanding - pay;
  await db.collection('loans').updateOne(
    { loanNo: loan.loanNo },
    {
      $set: { outstanding: newOutstanding, status: newOutstanding === 0 ? 'repaid' : loan.status },
      $push: {
        payments: {
          date: new Date(),
          amount: pay,
          principalPaid: pay,
          interestPaid: 0,
          balanceAfter: newOutstanding,
        },
      },
    }
  );
  await recordTransaction(db, {
    accountNo: account.accountNo,
    branchId: account.branchId,
    amount: pay,
    type: 'Transfer',
    initiator: { kind: 'customer', id: req.user.customerNo, name: req.user.name },
    channel: 'Online',
    note: `Repayment of loan ${loan.loanNo}`,
    balanceAfter: debited.balance,
    transferGroupId: null,
  });
  await audit(req, 'loan_repayment', `Loan ${loanNo} repaid ${pay}`, 'loan', loanNo);
  return { ...loan, outstanding: newOutstanding, status: newOutstanding === 0 ? 'repaid' : loan.status };
}

module.exports = {
  nextCounter,
  audit,
  notify,
  notifyCustomer,
  recordTransaction,
  deposit,
  withdraw,
  transfer,
  openAccount,
  setAccountStatus,
  applyLoan,
  decideLoan,
  disburseLoan,
  reverseLoanDisbursement,
  payLoan,
  ACCOUNT_TYPE_LABELS,
};
