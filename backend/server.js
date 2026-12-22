require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { initPool, closePool, query } = require('./db');
const { initMongo, closeMongo } = require('./mongo/db');
const mongoRoutes = require('./mongo/routes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

const availability = { oracle: false, mongo: false };

/**
 * Centralized Oracle error responder — returns clean JSON including ORA code.
 */
function handleOracleError(res, err, context) {
  const errorNum = err && typeof err.errorNum === 'number' ? err.errorNum : null;
  const oraCode = errorNum !== null ? `ORA-${String(errorNum).padStart(5, '0')}` : null;
  const message = err && err.message ? err.message : 'Unexpected database error';

  console.error(`[API Error] ${context}:`, oraCode ? `${oraCode} - ${message}` : message);

  const status = errorNum === 1017 || errorNum === 12170 || errorNum === 12541 ? 503 : 500;
  return res.status(status).json({
    error: `Failed to ${context}`,
    oraCode,
    message,
  });
}

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    const rows = await query('SELECT 1 AS ok FROM DUAL');
    res.json({ status: 'ok', database: 'connected', result: rows[0] });
  } catch (err) {
    handleOracleError(res, err, 'check database health');
  }
});

// GET /api/accounts  (optional ?city=Islamabad)
app.get('/api/accounts', async (req, res) => {
  try {
    const city = typeof req.query.city === 'string' && req.query.city.trim() !== ''
      ? req.query.city.trim()
      : null;

    const sql = `
      SELECT a.AccountNo,
             a.BranchID,
             b.BranchName,
             b.City,
             a.Balance,
             CASE
               WHEN sa.AccountNo IS NOT NULL THEN 'Savings'
               WHEN ca.AccountNo IS NOT NULL THEN 'Checking'
               ELSE 'General'
             END AS AccountType,
             sa.InterestRate,
             ca.OverdraftLimit,
             (
               SELECT LISTAGG(p.FirstName || ' ' || p.LastName || ' (' || ao.OwnershipType || ')', ', ')
                        WITHIN GROUP (ORDER BY ao.OwnershipType DESC, p.PersonID)
               FROM   ACCOUNT_OWNER ao
               JOIN   PERSON p ON p.PersonID = ao.PersonID
               WHERE  ao.AccountNo = a.AccountNo
             ) AS Owners
      FROM   ACCOUNT a
      JOIN   BRANCH b            ON b.BranchID   = a.BranchID
      LEFT JOIN SAVINGS_ACCOUNT sa  ON sa.AccountNo = a.AccountNo
      LEFT JOIN CHECKING_ACCOUNT ca ON ca.AccountNo = a.AccountNo
      WHERE  (:city IS NULL OR UPPER(b.City) = UPPER(:city))
      ORDER BY a.AccountNo
    `;

    const rows = await query(sql, { city });
    res.json(rows);
  } catch (err) {
    handleOracleError(res, err, 'fetch accounts');
  }
});

// GET /api/branches
app.get('/api/branches', async (_req, res) => {
  try {
    const sql = `
      SELECT b.BranchID,
             b.BranchName,
             b.Street,
             b.City,
             b.ManagerID,
             CASE
               WHEN mp.PersonID IS NOT NULL THEN mp.FirstName || ' ' || mp.LastName
               ELSE 'Unassigned'
             END AS ManagerName,
             COUNT(DISTINCT a.AccountNo) AS AccountCount,
             NVL(SUM(a.Balance), 0)      AS TotalBalance
      FROM   BRANCH b
      LEFT JOIN EMPLOYEE me ON me.EmployeeID = b.ManagerID
      LEFT JOIN PERSON mp   ON mp.PersonID   = me.PersonID
      LEFT JOIN ACCOUNT a   ON a.BranchID    = b.BranchID
      GROUP BY b.BranchID, b.BranchName, b.Street, b.City, b.ManagerID,
               mp.PersonID, mp.FirstName, mp.LastName
      ORDER BY b.BranchID
    `;

    const rows = await query(sql);
    res.json(rows);
  } catch (err) {
    handleOracleError(res, err, 'fetch branches');
  }
});

// GET /api/branches/:id/accounts
app.get('/api/branches/:id/accounts', async (req, res) => {
  const branchId = Number(req.params.id);
  if (!Number.isInteger(branchId) || branchId <= 0) {
    return res.status(400).json({
      error: 'Invalid branch ID',
      oraCode: null,
      message: 'Branch ID must be a positive integer.',
    });
  }

  try {
    const branchCheck = await query(
      'SELECT BranchID, BranchName, City FROM BRANCH WHERE BranchID = :id',
      { id: branchId }
    );
    if (branchCheck.length === 0) {
      return res.status(404).json({
        error: 'Branch not found',
        oraCode: null,
        message: `No branch exists with BranchID ${branchId}.`,
      });
    }

    const sql = `
      SELECT a.AccountNo,
             a.BranchID,
             b.BranchName,
             b.City,
             a.Balance,
             CASE
               WHEN sa.AccountNo IS NOT NULL THEN 'Savings'
               WHEN ca.AccountNo IS NOT NULL THEN 'Checking'
               ELSE 'General'
             END AS AccountType,
             sa.InterestRate,
             ca.OverdraftLimit
      FROM   ACCOUNT a
      JOIN   BRANCH b               ON b.BranchID   = a.BranchID
      LEFT JOIN SAVINGS_ACCOUNT sa  ON sa.AccountNo = a.AccountNo
      LEFT JOIN CHECKING_ACCOUNT ca ON ca.AccountNo = a.AccountNo
      WHERE  a.BranchID = :id
      ORDER BY a.AccountNo
    `;

    const accounts = await query(sql, { id: branchId });
    res.json({
      branch: branchCheck[0],
      accounts,
    });
  } catch (err) {
    handleOracleError(res, err, 'fetch accounts for branch');
  }
});

// GET /api/customers
app.get('/api/customers', async (_req, res) => {
  try {
    const sql = `
      SELECT c.CustomerID,
             p.PersonID,
             p.FirstName,
             p.LastName,
             p.FirstName || ' ' || p.LastName AS FullName,
             TO_CHAR(p.DOB, 'YYYY-MM-DD')     AS DOB,
             c.Email,
             CASE WHEN e.EmployeeID IS NOT NULL THEN 1 ELSE 0 END AS IsEmployee,
             (
               SELECT LISTAGG(cp.PhoneNumber || ' (' || cp.PhoneType || ')', ', ')
                        WITHIN GROUP (ORDER BY cp.PhoneType, cp.PhoneNumber)
               FROM   CUSTOMER_PHONE cp
               WHERE  cp.CustomerID = c.CustomerID
             ) AS Phones,
             (
               SELECT COUNT(*)
               FROM   ACCOUNT_OWNER ao
               WHERE  ao.PersonID = p.PersonID
             ) AS AccountCount
      FROM   CUSTOMER c
      JOIN   PERSON p        ON p.PersonID = c.PersonID
      LEFT JOIN EMPLOYEE e   ON e.PersonID = p.PersonID
      ORDER BY c.CustomerID
    `;

    const rows = await query(sql);
    res.json(rows);
  } catch (err) {
    handleOracleError(res, err, 'fetch customers');
  }
});

// GET /api/transactions  (optional ?city=Islamabad)
app.get('/api/transactions', async (req, res) => {
  try {
    const city = typeof req.query.city === 'string' && req.query.city.trim() !== ''
      ? req.query.city.trim()
      : null;

    const sql = `
      SELECT t.TransID,
             t.AccountNo,
             b.BranchName,
             b.City,
             TO_CHAR(t.TransDate, 'YYYY-MM-DD') AS TransDate,
             t.Amount,
             t.TransType,
             t.InitiatorID,
             CASE
               WHEN ti.CustomerID IS NOT NULL THEN 'Customer'
               WHEN ti.EmployeeID IS NOT NULL THEN 'Employee'
               ELSE 'Unknown'
             END AS InitiatorRole,
             CASE
               WHEN cp.PersonID IS NOT NULL THEN cp.FirstName || ' ' || cp.LastName
               WHEN ep.PersonID IS NOT NULL THEN ep.FirstName || ' ' || ep.LastName
               ELSE 'Unassigned'
             END AS InitiatorName
      FROM   TRANSACTION_LOG t
      JOIN   ACCOUNT a                  ON a.AccountNo    = t.AccountNo
      JOIN   BRANCH b                   ON b.BranchID     = a.BranchID
      LEFT JOIN TRANSACTION_INITIATOR ti ON ti.InitiatorID = t.InitiatorID
      LEFT JOIN CUSTOMER c              ON c.CustomerID   = ti.CustomerID
      LEFT JOIN PERSON cp               ON cp.PersonID    = c.PersonID
      LEFT JOIN EMPLOYEE e              ON e.EmployeeID   = ti.EmployeeID
      LEFT JOIN PERSON ep               ON ep.PersonID    = e.PersonID
      WHERE  (:city IS NULL OR UPPER(b.City) = UPPER(:city))
      ORDER BY t.TransDate DESC, t.TransID DESC
    `;

    const rows = await query(sql, { city });
    res.json(rows);
  } catch (err) {
    handleOracleError(res, err, 'fetch transactions');
  }
});

// GET /api/loans
app.get('/api/loans', async (_req, res) => {
  try {
    const sql = `
      SELECT l.LoanNo,
             l.BranchID,
             b.BranchName,
             b.City,
             l.PersonID,
             p.FirstName || ' ' || p.LastName AS BorrowerName,
             l.Amount,
             l.InterestRate
      FROM   LOAN l
      JOIN   BRANCH b ON b.BranchID = l.BranchID
      JOIN   PERSON p ON p.PersonID = l.PersonID
      ORDER BY l.LoanNo
    `;

    const rows = await query(sql);
    res.json(rows);
  } catch (err) {
    handleOracleError(res, err, 'fetch loans');
  }
});

// Data-source availability for the UI switch
app.get('/api/sources', (_req, res) => {
  res.json({
    oracle: { available: availability.oracle, label: 'Oracle FreeSQL' },
    mongo: { available: availability.mongo, label: 'MongoDB' },
  });
});

// MongoDB-backed banking application (auth, role-based views, operations)
app.use('/api/mongo', mongoRoutes);

// Global error handler (Mongo/HTTP errors raised by async routes)
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 11000 ? 409 : 500);
  const message =
    err.code === 11000 ? 'A record with that unique value already exists.' : err.message || 'Unexpected error';
  if (status >= 500) console.error('[API Error]', err);
  res.status(status).json({ error: message, details: err.details || null });
});

// Fallback 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    oraCode: null,
    message: `No endpoint registered for ${req.method} ${req.originalUrl}`,
  });
});

async function start() {
  try {
    await initPool();
    availability.oracle = true;
    console.log('Oracle FreeSQL Thin-mode connection pool created.');
  } catch (err) {
    console.warn(`Oracle source unavailable: ${err.message}`);
  }

  try {
    await initMongo();
    availability.mongo = true;
    console.log('MongoDB source connected.');
  } catch (err) {
    console.warn(`MongoDB source unavailable: ${err.message}`);
  }

  if (!availability.oracle && !availability.mongo) {
    console.error('Neither Oracle nor MongoDB is available - check backend/.env.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Bank Accounts API listening on http://localhost:${PORT}`);
    console.log(`  Oracle: ${availability.oracle ? 'available' : 'not configured'} | MongoDB: ${availability.mongo ? 'available' : 'unavailable'}`);
  });
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing database connections...`);
  try {
    await Promise.allSettled([closePool(), closeMongo()]);
    process.exit(0);
  } catch (err) {
    console.error('Error closing connections:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
