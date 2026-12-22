/**
 * Deterministic seed-data generator for the PakBank MongoDB database.
 *
 * Produces the same data on every run (seeded PRNG) so that the credentials
 * file, the report figures and the tests all agree.
 */

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261222);

const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const money = (min, max) => Math.round(randInt(min, max) / 500) * 500;

const pad = (n, width) => String(n).padStart(width, '0');
const iso = (y, m, d, h = 10, mi = 0) => new Date(Date.UTC(y, m - 1, d, h, mi));

// Dates never fall after "today" (2026-12-22) so the demo data looks plausible.
const PAST_BASE = Date.UTC(2026, 0, 1);
const randomPastDate = () =>
  new Date(
    PAST_BASE +
      randInt(0, 354) * 86400000 +
      randInt(8, 18) * 3600000 +
      randInt(0, 59) * 60000
  );

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '.');

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------
const BRANCHES = [
  { branchId: 1, branchCode: 'ISB-01', name: 'Islamabad Blue Area Branch', street: 'Jinnah Avenue, Plot 14', city: 'Islamabad', postalCode: '44000', phone: '051-2824411' },
  { branchId: 2, branchCode: 'LHR-01', name: 'Lahore Gulberg Branch', street: 'Main Boulevard, Block K', city: 'Lahore', postalCode: '54000', phone: '042-35712345' },
  { branchId: 3, branchCode: 'KHI-01', name: 'Karachi Clifton Branch', street: 'Khayaban-e-Iqbal, Block 4', city: 'Karachi', postalCode: '75600', phone: '021-35861234' },
  { branchId: 4, branchCode: 'RWP-01', name: 'Rawalpindi Saddar Branch', street: 'Bank Road, Saddar', city: 'Rawalpindi', postalCode: '46000', phone: '051-5123456' },
  { branchId: 5, branchCode: 'PSH-01', name: 'Peshawar University Road Branch', street: 'University Road, Phase 2', city: 'Peshawar', postalCode: '25000', phone: '091-5841234' },
  { branchId: 6, branchCode: 'MUX-01', name: 'Multan Cantt Branch', street: 'Abdali Road, Cantt', city: 'Multan', postalCode: '60000', phone: '061-4578123' },
];

const BASE_PEOPLE = [
  ['Ahmed', 'Khan', '1988-03-14'],
  ['Fatima', 'Zahra', '1992-07-22'],
  ['Bilal', 'Siddiqui', '1985-11-05'],
  ['Ayesha', 'Malik', '1995-01-19'],
  ['Omar', 'Farooq', '1990-06-30'],
  ['Zainab', 'Raza', '1993-09-12'],
  ['Hamza', 'Tariq', '1997-04-08'],
  ['Elena', 'Rostova', '1986-12-03'],
  ['Marcus', 'Chen', '1989-02-17'],
  ['Sophia', 'Williams', '1994-08-25'],
  ['Daniel', 'Brooks', '1991-05-11'],
  ['Kenji', 'Takahashi', '1983-10-15'],
  ['Nadia', 'Qureshi', '1996-03-28'],
];

const EXTRA_PEOPLE = [
  ['Sana', 'Iqbal', '1998-02-11'], ['Usman', 'Sheikh', '1984-09-03'],
  ['Maria', 'Santos', '1990-12-19'], ['Arjun', 'Mehta', '1987-06-07'],
  ['Hina', 'Baig', '1999-10-24'], ['Tariq', 'Mahmood', '1982-01-30'],
  ['Chen', 'Wei', '1991-07-14'], ["Sarah", "O'Connor", '1993-05-09'],
  ['Imran', 'Shah', '1986-08-21'], ['Nida', 'Aslam', '1997-11-16'],
  ['David', 'Kim', '1988-04-02'], ['Rabia', 'Hussain', '1995-12-27'],
  ['Kashif', 'Ali', '1980-03-18'], ['Emma', 'Brown', '1992-09-05'],
  ['Sohail', 'Ahmed', '1989-10-10'], ['Mehwish', 'Akhtar', '1994-01-23'],
  ['Daniel', 'Okafor', '1983-07-31'], ['Amina', 'Yusuf', '1996-06-14'],
  ['Hassan', 'Javed', '1990-11-02'], ['Priya', 'Nair', '1997-03-09'],
  ['Lucas', 'Fernandes', '1985-01-26'], ['Mahnoor', 'Saeed', '1999-08-30'],
  ['Kamran', 'Yousaf', '1984-04-17'], // person 36 - administrator
];

const CUSTOMER_PERSON_IDS = [1, 2, 3, 4, 5, 6, 7, 14, 15, 16, 17, 18, 21, 22, 23, 25, 27, 29, 30, 32];
const EMPLOYEE_PERSON_IDS = [1, 8, 9, 19, 20, 24, 26, 28, 31, 33, 34, 35];
const CUSTOMER_LOGIN_PERSON_IDS = [2, 3, 4, 5, 6, 7, 14, 15, 16, 17, 18, 21];

const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Multan'];
const STREETS = ['Main Road', 'Model Town', 'Satellite Town', 'Gulshan Colony', 'Cantt Area', 'University Road'];

const ROLE_PASSWORDS = {
  admin: 'Admin@2026',
  manager: 'Manager@2026',
  teller: 'Teller@2026',
  customer: 'Customer@2026',
};

function personEmail(first, last, i) {
  const domain = i % 3 === 0 ? 'globalmail.com' : 'pakbankmail.pk';
  return `${slug(first)}.${slug(last)}@${domain}`.replace(/\.\./g, '.');
}

function buildSeed() {
  // ---------------- people ----------------
  const people = [];
  [...BASE_PEOPLE, ...EXTRA_PEOPLE].forEach(([first, last, dob], idx) => {
    people.push({
      personId: idx + 1,
      firstName: first,
      lastName: last,
      fullName: `${first} ${last}`,
      dob,
      cnic: `35202-${pad(randInt(1000000, 9999999), 7)}-${randInt(1, 9)}`,
    });
  });
  const personById = new Map(people.map((p) => [p.personId, p]));

  // ---------------- branches ----------------
  const branches = BRANCHES.map((b) => ({
    branchId: b.branchId,
    branchCode: b.branchCode,
    name: b.name,
    phone: b.phone,
    address: { street: b.street, city: b.city, postalCode: b.postalCode },
    managerEmployeeId: null,
    openedAt: iso(2015, ((b.branchId * 3) % 12) + 1, 10),
  }));

  // ---------------- employees ----------------
  const employeeSpecs = [
    [1, 1, 'Branch Manager', 'manager'], [8, 2, 'Branch Manager', 'manager'],
    [9, 3, 'Branch Manager', 'manager'], [19, 4, 'Branch Manager', 'manager'],
    [20, 5, 'Branch Manager', 'manager'], [24, 6, 'Branch Manager', 'manager'],
    [26, 1, 'Senior Teller', 'teller'], [28, 2, 'Teller', 'teller'],
    [31, 3, 'Teller', 'teller'], [33, 4, 'Teller', 'teller'],
    [34, 5, 'Loan Officer', 'loan_officer'], [35, 6, 'Loan Officer', 'loan_officer'],
    [36, 1, 'System Administrator', 'admin'],
  ];
  const employees = employeeSpecs.map(([personId, branchId, jobTitle, role], i) => {
    const p = personById.get(personId);
    return {
      employeeNo: 201 + i,
      personId,
      branchId,
      jobTitle,
      role,
      hireDate: iso(2016 + (i % 8), (i % 12) + 1, 5 + i),
      salary: 90000 + i * 12000,
      active: true,
      email: personEmail(p.firstName, p.lastName, personId),
    };
  });
  for (const b of branches) {
    const mgr = employees.find((e) => e.branchId === b.branchId && e.role === 'manager');
    b.managerEmployeeId = mgr ? mgr.employeeNo : null;
  }

  // ---------------- customers ----------------
  const customers = CUSTOMER_PERSON_IDS.map((personId, i) => {
    const p = personById.get(personId);
    const city = CITIES[i % CITIES.length];
    const phones = [
      { number: `+92-3${randInt(10, 49)}-${pad(randInt(1000000, 9999999), 7)}`, type: 'Mobile', primary: true },
    ];
    if (i % 3 === 0) phones.push({ number: `0${randInt(21, 91)}-${randInt(3000000, 5999999)}`, type: 'Home', primary: false });
    if (i % 5 === 0) phones.push({ number: `0${randInt(21, 91)}-${randInt(3000000, 5999999)}`, type: 'Work', primary: false });
    return {
      customerNo: 101 + i,
      personId,
      email: personEmail(p.firstName, p.lastName, personId),
      phones,
      address: { street: `${randInt(1, 200)} ${pick(STREETS)}`, city, postalCode: `${randInt(44000, 60000)}` },
      kycStatus: i % 7 === 0 ? 'Pending' : 'Verified',
      riskLevel: i % 9 === 0 ? 'High' : i % 4 === 0 ? 'Medium' : 'Low',
      occupation: pick(['Engineer', 'Teacher', 'Doctor', 'Business Owner', 'Student', 'Consultant', 'Government Officer']),
      createdAt: iso(2018 + (i % 6), (i % 12) + 1, 12),
    };
  });
  const customerByPerson = new Map(customers.map((c) => [c.personId, c]));

  // ---------------- accounts ----------------
  const accounts = [];
  const ACCOUNT_COUNT = 48;
  for (let i = 0; i < ACCOUNT_COUNT; i++) {
    const accountNo = 1000 + i;
    const type = i % 2 === 0 ? 'savings' : 'checking';
    const primaryPerson = CUSTOMER_PERSON_IDS[i % CUSTOMER_PERSON_IDS.length];
    const owners = [{ personId: primaryPerson, ownershipType: 'Primary', since: iso(2019 + (i % 6), (i % 12) + 1, 3) }];
    if (i % 4 === 0) {
      let joint = CUSTOMER_PERSON_IDS[(i * 7 + 3) % CUSTOMER_PERSON_IDS.length];
      if (joint === primaryPerson) joint = CUSTOMER_PERSON_IDS[(i + 1) % CUSTOMER_PERSON_IDS.length];
      owners.push({ personId: joint, ownershipType: 'Joint', since: iso(2020 + (i % 5), (i % 12) + 1, 17) });
    }
    if (i === 0) owners.push({ personId: 5, ownershipType: 'Joint', since: iso(2020, 2, 10) });
    if (i === 5) {
      owners.length = 0;
      owners.push({ personId: 7, ownershipType: 'Primary', since: iso(2019, 5, 2) });
      owners.push({ personId: 10, ownershipType: 'Joint', since: iso(2021, 8, 9) });
    }
    const status = i === 33 ? 'closed' : i === 18 || i === 27 ? 'frozen' : 'active';
    const account = {
      accountNo,
      branchId: (i % 6) + 1,
      type,
      balance: 0,
      status,
      owners,
      openedAt: iso(2019 + (i % 6), (i % 12) + 1, 4),
      closedAt: status === 'closed' ? iso(2026, 6, 30) : null,
    };
    if (type === 'savings') account.interestRate = Number((6.5 + (i % 9) * 0.5).toFixed(2));
    else account.overdraftLimit = 10000 + (i % 8) * 8000;
    accounts.push(account);
  }

  // ---------------- transactions ----------------
  const transactions = [];
  let txnNo = 5000;
  const noTxnAccounts = new Set([4, 10, 17, 33]);
  accounts.forEach((account) => {
    if (noTxnAccounts.has(account.accountNo - 1000)) return;
    const count = randInt(6, 20);
    let balance = money(5000, 60000);
    const rows = [];
    for (let j = 0; j < count; j++) {
      const type = rand() < 0.45 ? 'Deposit' : rand() < 0.55 ? 'Withdrawal' : 'Transfer';
      let amount = money(500, 60000);
      if (type !== 'Deposit' && amount > balance) amount = Math.max(100, Math.floor(balance / 2));
      if (type === 'Deposit') balance += amount;
      else balance -= amount;
      const useCustomer = rand() < 0.6;
      let initiator;
      if (useCustomer) {
        const c = pick(customers);
        initiator = { kind: 'customer', id: c.customerNo, name: personById.get(c.personId).fullName };
      } else {
        const e = pick(employees);
        initiator = { kind: 'employee', id: e.employeeNo, name: personById.get(e.personId).fullName };
      }
      rows.push({
        transactionNo: txnNo++,
        accountNo: account.accountNo,
        branchId: account.branchId,
        date: randomPastDate(),
        amount,
        type,
        initiator,
        status: account.status === 'active' ? (rand() < 0.97 ? 'posted' : 'pending') : 'posted',
        channel: pick(['Teller', 'Online', 'ATM', 'Mobile']),
        balanceAfter: balance,
        transferGroupId: type === 'Transfer' ? `TRF-${txnNo}` : null,
        note: type === 'Transfer' ? 'Internal transfer' : null,
      });
    }
    rows.sort((a, b) => a.date - b.date);
    let running = money(5000, 60000);
    for (const r of rows) {
      running += r.type === 'Deposit' ? r.amount : -r.amount;
      if (running < 0) running = 0;
      r.balanceAfter = running;
      transactions.push(r);
    }
    account.balance = account.status === 'closed' ? 0 : running;
    if (account.status === 'frozen') account.balance = running;
  });

  // ---------------- loans ----------------
  const loanStatuses = ['pending', 'pending', 'pending', 'pending', 'approved', 'approved', 'active', 'active', 'active', 'active', 'active', 'active', 'repaid', 'repaid', 'repaid', 'rejected'];
  const loans = loanStatuses.map((status, i) => {
    const customer = customers[(i * 3) % customers.length];
    const branchId = (i % 6) + 1;
    const principal = money(150000, 1500000);
    const interestRate = Number((9 + (i % 7) * 0.75).toFixed(2));
    const termMonths = pick([12, 24, 36, 48, 60]);
    const paid = status === 'repaid' ? principal : status === 'active' ? Math.round(principal * (0.1 + (i % 5) * 0.1)) : 0;
    const payments = [];
    const nPayments = status === 'repaid' ? 6 : status === 'active' ? (i % 4) + 1 : 0;
    for (let k = 1; k <= nPayments; k++) {
      payments.push({
        date: iso(2026, Math.min(12, k * 2), 5 + k),
        amount: Math.round(principal / nPayments),
        principalPaid: Math.round(principal / nPayments),
        interestPaid: Math.round((principal - paid) * (interestRate / 100 / 12)),
        balanceAfter: Math.max(0, principal - Math.round((principal / nPayments) * k)),
      });
    }
    return {
      loanNo: 7001 + i,
      branchId,
      personId: customer.personId,
      customerNo: customer.customerNo,
      principal,
      outstanding: status === 'repaid' ? 0 : principal - paid,
      interestRate,
      termMonths,
      status,
      purpose: pick(['Home renovation', 'Business expansion', 'Vehicle purchase', 'Education', 'Medical expenses', 'Agriculture']),
      appliedAt: iso(2026, (i % 12) + 1, 8),
      approvedAt: ['approved', 'active', 'repaid'].includes(status) ? iso(2026, (i % 12) + 1, 15) : null,
      approvedBy: ['approved', 'active', 'repaid'].includes(status) ? employees.find((e) => e.branchId === branchId && e.role === 'manager')?.employeeNo : null,
      remarks: status === 'rejected' ? 'Insufficient income evidence' : null,
      payments,
    };
  });

  // ---------------- users ----------------
  const users = [];
  const person = (id) => personById.get(id);
  const makeUser = (email, role, personId, extra = {}) => {
    users.push({
      email,
      role,
      personId,
      password: ROLE_PASSWORDS[role],
      branchId: null,
      customerNo: null,
      employeeNo: null,
      active: true,
      ...extra,
    });
  };

  makeUser('admin@pakbank.local', 'admin', 36, {
    employeeNo: employees.find((e) => e.personId === 36).employeeNo,
  });
  employees
    .filter((e) => e.role === 'manager')
    .forEach((e) => {
      const b = branches.find((x) => x.branchId === e.branchId);
      makeUser(`manager.${b.branchCode.slice(0, 3).toLowerCase()}@pakbank.local`, 'manager', e.personId, { branchId: e.branchId, employeeNo: e.employeeNo });
    });
  employees
    .filter((e) => e.role === 'teller')
    .forEach((e) => {
      const b = branches.find((x) => x.branchId === e.branchId);
      makeUser(`teller.${b.branchCode.slice(0, 3).toLowerCase()}@pakbank.local`, 'teller', e.personId, { branchId: e.branchId, employeeNo: e.employeeNo });
    });
  CUSTOMER_LOGIN_PERSON_IDS.forEach((personId) => {
    const c = customerByPerson.get(personId);
    makeUser(c.email, 'customer', personId, { customerNo: c.customerNo });
  });

  // ---------------- beneficiaries ----------------
  const beneficiaries = [];
  let benId = 1;
  customers.forEach((c, i) => {
    if (i % 2 !== 0) return;
    for (let k = 0; k < 2; k++) {
      beneficiaries.push({
        beneficiaryId: benId++,
        customerNo: c.customerNo,
        name: pick(['Ali Raza', 'Mariam Khan', 'Usman Traders', 'Green Valley School', 'Sana Enterprises', 'John Mathew']),
        bankName: k === 0 ? 'PakBank' : pick(['HBL', 'Meezan Bank', 'UBL']),
        accountNo: `${randInt(10000000, 99999999)}`,
        nickname: k === 0 ? 'Family' : 'Business',
        createdAt: randomPastDate(),
      });
    }
  });

  // ---------------- notifications & audit ----------------
  const notifications = [];
  const auditLogs = [];
  users.forEach((u, i) => {
    notifications.push({
      userEmail: u.email,
      title: i % 2 === 0 ? 'Welcome to PakBank online banking' : 'Your statement is ready',
      body:
        i % 2 === 0
          ? 'Your account has been successfully linked to the online portal.'
          : 'A new monthly statement has been generated for your accounts.',
      read: i % 3 === 0,
      createdAt: randomPastDate(),
    });
  });
  const auditActions = [
    ['login', 'User signed in'], ['transfer', 'Processed a transfer'],
    ['loan_decision', 'Reviewed a loan application'], ['account_freeze', 'Froze an account'],
    ['user_role_update', 'Updated a user role'], ['account_open', 'Opened a new account'],
  ];
  const entityByAction = {
    login: 'session',
    transfer: 'account',
    loan_decision: 'loan',
    account_freeze: 'account',
    user_role_update: 'user',
    account_open: 'account',
  };
  for (let i = 0; i < 30; i++) {
    const [action, detail] = auditActions[i % auditActions.length];
    const actor = users[i % users.length];
    const entity = entityByAction[action] || 'system';
    const entityId =
      entity === 'account' ? String(1000 + (i % 48)) :
      entity === 'loan' ? String(7001 + (i % 16)) :
      entity === 'user' ? actor.email :
      `S-${1000 + i}`;
    auditLogs.push({
      actorEmail: actor.email,
      actorRole: actor.role,
      action,
      detail,
      entity,
      entityId,
      createdAt: randomPastDate(),
    });
  }

  return { people, branches, employees, customers, accounts, transactions, loans, users, beneficiaries, notifications, auditLogs };
}

module.exports = { buildSeed, ROLE_PASSWORDS, BRANCHES, CUSTOMER_PERSON_IDS };
