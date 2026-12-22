const { getDb } = require('./db');

const fullName = (p) => (p ? `${p.firstName} ${p.lastName}` : null);

async function mapsFor({ personIds = [], branchIds = [], employeeNos = [] }) {
  const db = getDb();
  const [people, branches, employees] = await Promise.all([
    personIds.length
      ? db.collection('people').find({ personId: { $in: [...new Set(personIds)] } }).toArray()
      : [],
    branchIds.length
      ? db.collection('branches').find({ branchId: { $in: [...new Set(branchIds)] } }).toArray()
      : [],
    employeeNos.length
      ? db.collection('employees').find({ employeeNo: { $in: [...new Set(employeeNos)] } }).toArray()
      : [],
  ]);
  return {
    people: new Map(people.map((p) => [p.personId, p])),
    branches: new Map(branches.map((b) => [b.branchId, b])),
    employees: new Map(employees.map((e) => [e.employeeNo, e])),
  };
}

async function accountViews(accounts) {
  if (!accounts.length) return [];
  const maps = await mapsFor({
    personIds: accounts.flatMap((a) => a.owners.map((o) => o.personId)),
    branchIds: accounts.map((a) => a.branchId),
  });
  return accounts.map((a) => {
    const branch = maps.branches.get(a.branchId);
    return {
      ...a,
      typeLabel: a.type === 'savings' ? 'Savings' : 'Checking',
      branchName: branch?.name || `Branch ${a.branchId}`,
      city: branch?.address?.city || null,
      owners: a.owners.map((o) => ({
        ...o,
        name: fullName(maps.people.get(o.personId)) || `Person ${o.personId}`,
      })),
    };
  });
}

async function transactionViews(txs) {
  if (!txs.length) return [];
  const maps = await mapsFor({ branchIds: txs.map((t) => t.branchId) });
  return txs.map((t) => {
    const branch = maps.branches.get(t.branchId);
    return { ...t, branchName: branch?.name || null, city: branch?.address?.city || null };
  });
}

async function loanViews(loans) {
  if (!loans.length) return [];
  const maps = await mapsFor({
    personIds: loans.map((l) => l.personId),
    branchIds: loans.map((l) => l.branchId),
  });
  return loans.map((l) => ({
    ...l,
    borrowerName: fullName(maps.people.get(l.personId)) || `Person ${l.personId}`,
    branchName: maps.branches.get(l.branchId)?.name || `Branch ${l.branchId}`,
    city: maps.branches.get(l.branchId)?.address?.city || null,
  }));
}

async function employeeViews(employees) {
  if (!employees.length) return [];
  const maps = await mapsFor({
    personIds: employees.map((e) => e.personId),
    branchIds: employees.map((e) => e.branchId),
  });
  return employees.map((e) => ({
    ...e,
    name: fullName(maps.people.get(e.personId)) || `Person ${e.personId}`,
    branchName: maps.branches.get(e.branchId)?.name || `Branch ${e.branchId}`,
    city: maps.branches.get(e.branchId)?.address?.city || null,
  }));
}

async function customerViews(customers) {
  if (!customers.length) return [];
  const maps = await mapsFor({ personIds: customers.map((c) => c.personId) });
  return customers.map((c) => ({
    ...c,
    name: fullName(maps.people.get(c.personId)) || `Person ${c.personId}`,
  }));
}

async function branchViews(branches) {
  if (!branches.length) return [];
  const db = getDb();
  const managerNos = branches.map((b) => b.managerEmployeeId).filter((x) => x != null);
  const managers = managerNos.length
    ? await db.collection('employees').find({ employeeNo: { $in: managerNos } }).toArray()
    : [];
  const people = managers.length
    ? await db.collection('people').find({ personId: { $in: managers.map((m) => m.personId) } }).toArray()
    : [];
  const personMap = new Map(people.map((p) => [p.personId, p]));
  const managerMap = new Map(managers.map((m) => [m.employeeNo, m]));

  return branches.map((b) => {
    const mgr = managerMap.get(b.managerEmployeeId);
    const person = mgr ? personMap.get(mgr.personId) : null;
    return {
      ...b,
      managerName: person ? `${person.firstName} ${person.lastName}` : 'Unassigned',
    };
  });
}

module.exports = {
  fullName,
  accountViews,
  transactionViews,
  loanViews,
  employeeViews,
  customerViews,
  branchViews,
};
