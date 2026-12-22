/**
 * MongoDB collection validators and indexes.
 *
 * These play the role that CHECK constraints, UNIQUE constraints and the
 * disjointness triggers played in the Oracle schema:
 *   - $jsonSchema validators enforce types, enums, required fields and ranges
 *   - unique / partial indexes enforce key constraints
 *   - $expr rules enforce the savings/checking disjointness
 */
const COLLECTIONS = [
  'people',
  'customers',
  'employees',
  'branches',
  'accounts',
  'transactions',
  'loans',
  'users',
  'auditLogs',
  'notifications',
  'beneficiaries',
];

const VALIDATORS = {
  people: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['personId', 'firstName', 'lastName'],
      properties: {
        personId: { bsonType: 'int', minimum: 1 },
        firstName: { bsonType: 'string', minLength: 1, maxLength: 50 },
        lastName: { bsonType: 'string', minLength: 1, maxLength: 50 },
        dob: { bsonType: ['date', 'string', 'null'] },
        cnic: { bsonType: ['string', 'null'] },
      },
    },
  },
  customers: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['customerNo', 'personId', 'email', 'phones'],
      properties: {
        customerNo: { bsonType: 'int', minimum: 101 },
        personId: { bsonType: 'int', minimum: 1 },
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
        phones: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['number', 'type'],
            properties: {
              number: { bsonType: 'string', minLength: 5 },
              type: { enum: ['Mobile', 'Home', 'Work'] },
            },
          },
        },
        kycStatus: { enum: ['Pending', 'Verified', 'Rejected'] },
        riskLevel: { enum: ['Low', 'Medium', 'High'] },
        address: {
          bsonType: 'object',
          properties: {
            street: { bsonType: 'string' },
            city: { bsonType: 'string' },
            postalCode: { bsonType: 'string' },
          },
        },
      },
    },
  },
  employees: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['employeeNo', 'personId', 'branchId', 'jobTitle', 'role', 'salary'],
      properties: {
        employeeNo: { bsonType: 'int', minimum: 201 },
        personId: { bsonType: 'int', minimum: 1 },
        branchId: { bsonType: 'int', minimum: 1 },
        jobTitle: { bsonType: 'string' },
        role: { enum: ['manager', 'teller', 'loan_officer', 'admin'] },
        salary: { bsonType: ['int', 'double'], minimum: 1 },
      },
    },
  },
  branches: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['branchId', 'branchCode', 'name', 'address', 'phone'],
      properties: {
        branchId: { bsonType: 'int', minimum: 1 },
        branchCode: { bsonType: 'string', pattern: '^[A-Z]{3}-\\d{2}$' },
        name: { bsonType: 'string', minLength: 3 },
        phone: { bsonType: 'string' },
        address: {
          bsonType: 'object',
          required: ['street', 'city'],
          properties: {
            street: { bsonType: 'string' },
            city: { bsonType: 'string' },
            postalCode: { bsonType: 'string' },
          },
        },
        managerEmployeeId: { bsonType: ['int', 'null'] },
      },
    },
  },
  accounts: {
    $and: [
      {
        $jsonSchema: {
          bsonType: 'object',
          required: ['accountNo', 'branchId', 'type', 'balance', 'status', 'owners', 'openedAt'],
          properties: {
            accountNo: { bsonType: 'int', minimum: 1000 },
            branchId: { bsonType: 'int', minimum: 1 },
            type: { enum: ['savings', 'checking'] },
            balance: { bsonType: ['int', 'double', 'decimal'], minimum: 0 },
            status: { enum: ['active', 'frozen', 'closed'] },
            owners: {
              bsonType: 'array',
              minItems: 1,
              items: {
                bsonType: 'object',
                required: ['personId', 'ownershipType'],
                properties: {
                  personId: { bsonType: 'int', minimum: 1 },
                  ownershipType: { enum: ['Primary', 'Joint'] },
                  since: { bsonType: ['date', 'string'] },
                },
              },
            },
            interestRate: { bsonType: ['double', 'int', 'null'], minimum: 0 },
            overdraftLimit: { bsonType: ['double', 'int', 'null'], minimum: 0 },
          },
        },
      },
      {
        $expr: {
          $or: [
            {
              $and: [
                { $eq: ['$type', 'savings'] },
                { $isNumber: '$interestRate' },
                { $eq: [{ $type: '$overdraftLimit' }, 'missing'] },
              ],
            },
            {
              $and: [
                { $eq: ['$type', 'checking'] },
                { $isNumber: '$overdraftLimit' },
                { $eq: [{ $type: '$interestRate' }, 'missing'] },
              ],
            },
          ],
        },
      },
    ],
  },
  transactions: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['transactionNo', 'accountNo', 'branchId', 'date', 'amount', 'type', 'initiator', 'status'],
      properties: {
        transactionNo: { bsonType: 'int', minimum: 1 },
        accountNo: { bsonType: 'int', minimum: 1000 },
        branchId: { bsonType: 'int', minimum: 1 },
        date: { bsonType: ['date', 'string'] },
        amount: { bsonType: ['int', 'double'], minimum: 1 },
        type: { enum: ['Deposit', 'Withdrawal', 'Transfer'] },
        status: { enum: ['posted', 'pending', 'reversed'] },
        channel: { enum: ['Teller', 'Online', 'ATM', 'Mobile', 'System'] },
        initiator: {
          bsonType: 'object',
          required: ['kind', 'id'],
          properties: {
            kind: { enum: ['customer', 'employee'] },
            id: { bsonType: 'int', minimum: 1 },
            name: { bsonType: 'string' },
          },
        },
        balanceAfter: { bsonType: ['int', 'double', 'null'], minimum: 0 },
        transferGroupId: { bsonType: ['string', 'null'] },
        note: { bsonType: ['string', 'null'] },
      },
    },
  },
  loans: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['loanNo', 'branchId', 'personId', 'principal', 'outstanding', 'interestRate', 'termMonths', 'status'],
      properties: {
        loanNo: { bsonType: 'int', minimum: 7000 },
        branchId: { bsonType: 'int', minimum: 1 },
        personId: { bsonType: 'int', minimum: 1 },
        principal: { bsonType: ['int', 'double'], minimum: 1 },
        outstanding: { bsonType: ['int', 'double'], minimum: 0 },
        interestRate: { bsonType: ['int', 'double'], minimum: 0 },
        termMonths: { bsonType: 'int', minimum: 1 },
        status: { enum: ['pending', 'approved', 'active', 'repaid', 'rejected'] },
        payments: { bsonType: 'array' },
      },
    },
  },
  users: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'passwordHash', 'role', 'personId', 'active'],
      properties: {
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
        passwordHash: { bsonType: 'string', minLength: 20 },
        role: { enum: ['admin', 'manager', 'teller', 'customer'] },
        personId: { bsonType: 'int', minimum: 1 },
        branchId: { bsonType: ['int', 'null'] },
        active: { bsonType: 'bool' },
      },
    },
  },
  auditLogs: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['actorRole', 'action', 'createdAt'],
      properties: {
        actorRole: { enum: ['admin', 'manager', 'teller', 'customer', 'system'] },
        action: { bsonType: 'string', minLength: 2 },
      },
    },
  },
  notifications: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'title', 'read', 'createdAt'],
      properties: {
        userId: { bsonType: 'objectId' },
        title: { bsonType: 'string', minLength: 1 },
        read: { bsonType: 'bool' },
      },
    },
  },
  beneficiaries: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['customerNo', 'name', 'accountNo'],
      properties: {
        customerNo: { bsonType: 'int', minimum: 101 },
        name: { bsonType: 'string', minLength: 1 },
        bankName: { bsonType: 'string' },
        accountNo: { bsonType: 'string', minLength: 4 },
      },
    },
  },
};

async function setupCollections(db) {
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));

  for (const name of COLLECTIONS) {
    if (!existing.has(name)) {
      await db.createCollection(name, {
        validator: VALIDATORS[name],
        validationLevel: 'strict',
        validationAction: 'error',
      });
    } else {
      await db.command({
        collMod: name,
        validator: VALIDATORS[name],
        validationLevel: 'strict',
        validationAction: 'error',
      });
    }
  }

  await Promise.all([
    db.collection('people').createIndex({ personId: 1 }, { unique: true }),
    db.collection('customers').createIndex({ personId: 1 }, { unique: true }),
    db.collection('customers').createIndex({ email: 1 }, { unique: true }),
    db.collection('customers').createIndex({ customerNo: 1 }, { unique: true }),
    db.collection('employees').createIndex({ personId: 1 }, { unique: true }),
    db.collection('employees').createIndex({ employeeNo: 1 }, { unique: true }),
    db.collection('employees').createIndex({ branchId: 1 }),
    db.collection('branches').createIndex({ branchId: 1 }, { unique: true }),
    db.collection('branches').createIndex({ branchCode: 1 }, { unique: true }),
    db.collection('branches').createIndex(
      { managerEmployeeId: 1 },
      { unique: true, partialFilterExpression: { managerEmployeeId: { $type: 'int' } } }
    ),
    db.collection('accounts').createIndex({ accountNo: 1 }, { unique: true }),
    db.collection('accounts').createIndex({ branchId: 1 }),
    db.collection('accounts').createIndex({ 'owners.personId': 1 }),
    db.collection('accounts').createIndex({ status: 1 }),
    db.collection('transactions').createIndex({ transactionNo: 1 }, { unique: true }),
    db.collection('transactions').createIndex({ accountNo: 1, date: -1 }),
    db.collection('transactions').createIndex({ branchId: 1, date: -1 }),
    db.collection('transactions').createIndex({ transferGroupId: 1 }, { sparse: true }),
    db.collection('loans').createIndex({ loanNo: 1 }, { unique: true }),
    db.collection('loans').createIndex({ branchId: 1 }),
    db.collection('loans').createIndex({ personId: 1 }),
    db.collection('loans').createIndex({ status: 1 }),
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ role: 1 }),
    db.collection('users').createIndex({ branchId: 1 }),
    db.collection('auditLogs').createIndex({ createdAt: -1 }),
    db.collection('notifications').createIndex({ userId: 1, read: 1, createdAt: -1 }),
    db.collection('beneficiaries').createIndex({ customerNo: 1 }),
  ]);

  return { collections: COLLECTIONS.length };
}

module.exports = { setupCollections, COLLECTIONS, VALIDATORS };
